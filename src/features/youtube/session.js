/* Một phiên thuyết minh / phụ đề Việt trên một video: lịch đọc, giữ hình chờ, tiếng gốc.
   Chỉ có phụ đề (voiced = false) thì vẫn dịch cuốn chiếu nhưng không giữ hình, không đụng âm lượng và tốc độ. */

import { captionAt, viAt } from '../../core/dub/caption-lines.js';
import { planSpeech } from '../../core/dub/speech-plan.js';
import { locate, playing } from '../../core/dub/transcript.js';
import { createCaptionLayer } from './caption-layer.js';
import { playClip } from './clip-voice.js';
import { createEar } from './ear.js';
import { createEdgeVoice } from './edge-voice.js';
import { fetchAudio, restoreCc } from './hook-client.js';
import { createLineTranslator } from './line-translator.js';
import { cc, inAd, videoId } from './page.js';
import { createServerVoice } from './server-voice.js';
import { NOT_ENGLISH } from './transcript.js';
import { createVideoControl } from './video-control.js';

const TICK = 80;
const LEAD = 40;           // xin dịch lượt kế khi phần đã dịch chỉ còn ngần này giây phía trước
const LEAD_TTS = 100;      // như trên, khi dùng máy chủ TTS: dịch phải đi trước phần tạo giọng (AHEAD của server-voice.js)
const HOLD_MAX = 8000;     // giữ hình chờ bản dịch tối đa (ms)
const HOLD_MAX_EAR = 12000; // như trên, khi còn phải chờ nghe tiếng video
const FILL_MAX = 25000;    // dừng hình tạo dự trữ giọng tối đa (ms), rồi đọc tới đâu hay tới đó
const LATE_MAX = 2;        // giọng trễ hình quá số giây này thì giữ hình
const LOOP_GAP = 0.3;      // video tự lặp còn ngần này giây mà chưa đọc xong thì giữ hình
const DRY_MAX = 20000;     // chờ tiếng của video quá số ms này thì thôi
// Lý do đang giữ hình -> lời báo
const HOLD_TEXT = { translate: 'Đang dịch…', listen: 'Đang nghe video…', voice: 'Đang tạo giọng đọc…', speech: '' };
const RUNNING = 'Đang thuyết minh tiếng Việt';
const NO_AUDIO = 'Không lấy được tiếng của video này. Tải lại trang rồi thử lại nhé.';
const NO_VOICE = 'Trình duyệt này không có giọng đọc tiếng Việt. Hãy mở video bằng Microsoft Edge, hoặc đặt máy chủ TTS riêng trong cài đặt.';
const NO_SOUND = 'Trình duyệt chưa cho phát tiếng. Bấm vào video một lần rồi bật lại nhé.';

/**
 * short: đang ở trang Shorts   client; note: dòng trạng thái; settingsBtn(trang): nút mở cài đặt; dictionary: hộp dịch nhanh
 * findVoice(cài đặt giọng, chờ tối đa ms): giọng tiếng Việt của trình duyệt
 * onPaint(): trạng thái vừa đổi   onGone(): rời video hoặc extension vừa cập nhật
 * onFault(text, { settings, retry }): cả phiên không chạy tiếp được   onVoiceFault: chỉ giọng đọc hỏng
 * onDeaf(text): không nghe được tiếng nhưng video có phụ đề của YouTube để quay về
 */
export function createSession({ v, id, want, short, cfg, client, note, settingsBtn, dictionary, findVoice, onPaint, onGone, onFault, onVoiceFault, onDeaf }) {
  const { send } = client;
  const video = createVideoControl(v);
  const edge = createEdgeVoice();
  let caps = {}, info = { title: '', channel: '' };
  let ready = false, voiced = false, over = false, locked = false, ad = false;
  let units = [], next = 0;     // các đoạn lời thoại, và đoạn sắp đọc
  let cur = null;               // câu đang đọc: { u, vi, voice, clip, started, slow }
  let rest = null;              // phần còn lại của câu bị ngắt giữa chừng: { u, vi, t, clip, pos }
  let hold = '', holdAt = 0;    // đang giữ hình vì lý do gì, từ lúc nào
  let open = false;             // đang tạm phát tiếng gốc
  let fill = true, fillSec = 0; // cần xét việc tạo dự trữ giọng
  let noHold = false;           // người xem tự bấm phát lúc mình giữ hình: đừng giữ nữa cho tới câu kế
  let selfPlay = false;         // cú 'play' sắp tới là do mình
  let voice = null, server = null, serverRev = 0, serverTold = false, faults = 0, told = false;
  let ear = null, layer = null, status = '', timer = 0;
  let kind = '';                // phụ đề YouTube của video: 'asr' | 'manual' | '' (không có)
  let notice = '';              // điều cần nói lúc bắt đầu, thay cho câu "Đang thuyết minh"

  const translator = createLineTranslator({
    stream: client.stream,
    meta: () => ({ videoId: id, short, ...info }),
    onRows: tick,
    onFail() { if (open) openOriginal(); },
    onFatal: (error) => onFault(error, { settings: 'dub' })
  });
  const { vi } = translator;

  const sayStart = (text) => (notice ? note.say(notice, { ms: 10000, buttons: [settingsBtn('dub')] }) : note.say(text, { ms: 4000 }));

  /** Người xem tắt phụ đề bằng nút CC của YouTube thì phụ đề ở đây ẩn theo */
  const captionsOff = () => !ear && cc.off;
  const lead = () => (server ? LEAD_TTS : LEAD);
  const relocate = () => { next = locate(units, video.now); };
  const originalPart = () => (voiced ? cfg.dubOrigVolume / 100 : 1);
  const duck = () => video.original(originalPart());

  /* ---------- giữ hình, tiếng gốc ---------- */

  function holdFor(why) {
    if (hold) { hold = why; return; }
    hold = why;
    holdAt = Date.now();
    selfPlay = false;
    v.pause();
    if (HOLD_TEXT[why]) note.say(HOLD_TEXT[why]);
  }
  /** Chưa có gì để đọc ở chỗ này: giữ hình chờ, lâu quá thì phát tiếng gốc */
  function wait(why) {
    if (open) return;
    if (!hold) { holdFor(why); return; }
    if (hold !== why) { hold = why; if (why === 'voice') holdAt = Date.now(); note.say(HOLD_TEXT[why]); }
    // Chờ giọng: filling() và server.stuck lo chuyện chờ quá lâu
    if (why !== 'voice' && Date.now() - holdAt > (ear ? HOLD_MAX_EAR : HOLD_MAX)) { hold = ''; openOriginal(); playOn(); }
  }
  /** Tự phát tiếp: đánh dấu để sự kiện 'play' không bị hiểu là người xem bấm (sẽ làm nhảy mất đoạn) */
  function playOn() {
    selfPlay = true;
    v.play().catch(() => {});
  }
  function release() {
    if (!hold || locked) return;
    hold = '';
    if (!open) note.hide(); // đang phát tiếng gốc thì giữ dòng lý do
    playOn();
  }

  const aiTrouble = () => `${translator.error} Đang tự thử lại…`;
  const aiButtons = () => (translator.failing ? [settingsBtn('dub')] : []);
  /** Tạm phát tiếng gốc đủ to, luôn kèm lý do; có câu đọc được thì tự quay lại thuyết minh */
  function openOriginal(why = translator.failing ? aiTrouble() : 'Dịch chưa kịp, đang phát tiếng gốc…') {
    open = true;
    video.original();
    note.say(why, { buttons: aiButtons() });
  }

  /**
   * Có cần dừng để tạo dự trữ giọng không. Máy chủ chậm hơn người nói thì đọc ngay sẽ hụt sau mỗi câu,
   * nên gom lại chờ một lần cho đủ. Chỉ xét lúc bắt đầu đọc, sau khi tua, và khi đã phải dừng vì hụt.
   */
  function filling(t) {
    if (hold !== 'voice' && !fill) return false;
    const held = hold === 'voice' ? Date.now() - holdAt : 0;
    const left = Math.min(FILL_MAX - held, server.short(units, next, vi, t, translator.dead, video.rate));
    if (left <= 300 || server.stuck || server.resting || server.off || noHold) return fill = false;
    const sec = Math.ceil(left / 1000);
    wait('voice');
    if (fillSec !== sec) note.say(`Đang tạo sẵn giọng đọc, còn khoảng ${fillSec = sec} giây…`);
    return true;
  }

  /* ---------- vòng lặp chính ---------- */

  function tick() {
    if (over || !ready) return;
    if (!client.isAlive() || videoId() !== id || !v.isConnected) { onGone(); return; }
    if (inAd()) { enterAd(); return; }
    if (ad) {
      ad = false;
      video.adoptVolume();
      duck();
      relocate();
    }
    if (locked) return;
    if (layer.looking && !layer.settle()) { pump(); return; }
    if (!voiced) { follow(); return; }
    if (v.paused && !hold) { pump(); return; } // người xem dừng: vẫn dịch cho đủ phần phía trước
    if (v.seeking) return;
    const t = video.now;
    if (ear && (!v.muted || cfg.dubCapVi)) ear.step(t);
    if (over) return;
    pump();
    if (cur) keepPace(t); else readNext(t);
  }

  function enterAd() {
    if (ad) return;
    ad = true;
    cancelSpeech();
    rest = null;
    hold = '';
    note.hide();
    video.original();
    video.speed();
  }

  /** Đang đọc mà hình đã chạy quá xa sang câu kế, hoặc sắp lặp lại từ đầu (Shorts): giữ hình chờ giọng */
  function keepPace(t) {
    const nx = units[next];
    const late = (nx && t > nx.s + LATE_MAX * 1000 * video.rate) || (v.loop && t > (v.duration - LOOP_GAP * video.rate) * 1000);
    if (late && !hold && !noHold) holdFor('speech');
  }

  function readNext(t) {
    if (rest) { // vừa phát tiếp: đọc nốt câu đang dở
      const r = rest;
      rest = null;
      if (Math.abs(t - r.t) < 1500 && !v.muted) { read(r.u, r.vi, t, { from: r.t, clip: r.clip, pos: r.pos }); return; }
      next = locate(units, t);
    }
    if (hold === 'speech') release();
    const u = units[next], quiet = v.muted, rate = video.rate;
    if (ear && !quiet && !(u && u.s <= t) && !ear.ready(t)) {
      if (ear.dry > DRY_MAX) deaf(NO_AUDIO); else wait('listen');
      return;
    }
    if (!u) { release(); return; }
    if (hold && !quiet && !translator.settled(u.id) && u.s - t < 4000) { wait('translate'); return; } // sắp phải chờ dịch, giữ luôn cho khỏi giật
    const made = server ? server.status(u.id) : 'no'; // âm thanh từ máy chủ TTS của câu này
    if (made === 'ok' && !quiet && !open && t >= u.s - 60 && filling(t)) return;
    if (t < u.s - (made === 'ok' ? 0.05 : Math.min(1, edge.lag)) * 1000 * rate) { release(); return; } // gọi sớm để bù lúc Edge tải giọng
    if (quiet) { release(); if (t > u.s) next++; return; }
    if (translator.dead.has(u.id)) { openOriginal('Có câu AI không dịch được, tạm phát tiếng gốc…'); next++; return; }

    const due = t >= u.s - 60;
    /** Đang phát tiếng gốc mà câu này đã qua nửa: bỏ, chờ câu kế */
    const skipLate = () => { if (t > u.s + u.d * 500) next++; };
    const text = vi.get(u.id);
    if (!text) {
      if (translator.gaveUp) { onFault(translator.error, { retry: true }); return; } // đã đọc hết phần dịch xong mà AI vẫn lỗi
      if (open) skipLate(); else if (hold || due) wait('translate');
      return;
    }
    const slow = made === 'soon' && (server.resting || server.stuck); // máy chủ đang nghỉ hoặc đứng: giọng Edge đọc thay, không có thì tiếng gốc
    if (made === 'soon' && !(voice && slow)) {
      if (open) skipLate();
      else if (slow) { openOriginal('Máy chủ TTS chưa trả lời, tạm phát tiếng gốc…'); release(); }
      else if ((hold || due) && !filling(t)) wait('voice');
      return;
    }
    if (made === 'no' && !voice) {
      if (server.off) { onVoiceFault(server.off, { settings: 'dub', retry: true }); return; }
      openOriginal('Máy chủ TTS đang lỗi, tạm phát tiếng gốc…');
      release();
      next++;
      return;
    }
    if (open) { open = false; duck(); note.hide(); }
    release();
    read(u, text, t, { clip: made === 'ok' ? server.clip(u.id) : null });
  }

  /** Chỉ có phụ đề Việt: dịch từ dòng đang hiện trở đi, chậm thì báo chứ không giữ hình */
  function follow() {
    const t = video.now;
    if (ear && !v.paused && !v.seeking) {
      ear.step(t);
      if (over) return;
      if (ear.dry > DRY_MAX) { deaf(NO_AUDIO); return; }
    }
    if (captionsOff()) return; // không hiện gì thì khỏi dịch
    next = playing(units, t);
    pump();
    const u = units[next], late = !!u && u.s <= t && !translator.settled(u.id);
    if (late && translator.gaveUp) { onFault(translator.error, { retry: true }); return; }
    const text = late ? (translator.failing ? aiTrouble() : 'Đang dịch phụ đề…') : ear && !ear.ready(t) ? HOLD_TEXT.listen : '';
    if (text === note.text || (note.text && note.text !== status)) return; // đang có lời báo khác thì để yên
    status = text;
    note.say(text, { buttons: late ? aiButtons() : [] });
  }

  function pump() {
    const now = video.now;
    if (server && !v.muted) server.feed(units, next, vi, now, translator.dead, open);
    translator.pump({ units, next, now, lead: lead(), rate: video.rate });
  }

  /* ---------- đọc ---------- */

  /**
   * from: mốc video (ms) mà phần chữ này bắt đầu, khác đầu đoạn khi đọc nốt câu dở
   * clip, pos: âm thanh tạo sẵn và đọc từ giây thứ mấy; không có clip thì giọng Edge đọc
   */
  function read(u, text, t, { from = u.s, clip = null, pos = clip ? clip.a : 0, again = false } = {}) {
    next = units.indexOf(u) + 1;
    const nx = units[next], rate = video.rate;
    const plan = planSpeech({
      win: ((nx ? nx.s : u.s + u.d * 1000) - from) / 1000, rate, late: (t - from) / 1000 / rate,
      fixed: cfg.dubRate, maxRate: cfg.dubMaxRate,
      ...(clip ? { need: clip.z - pos, gap: 0.2 } : { vi: text, cps: edge.cps })
    });
    const one = cur = { u, vi: text, clip, voice: null, started: false, slow: false };
    noHold = false;
    video.speed(plan.video);

    const off = () => { cur = null; };
    const done = () => { off(); faults = 0; video.speed(); tick(); };
    const start = () => {
      one.started = true;
      if (!told) { told = true; sayStart(RUNNING); } else if (one.slow) note.hide();
    };
    const opts = { rate: plan.voice, volume: video.voiceVolume };
    if (clip) {
      one.voice = playClip(clip, { ...opts, pos, on: {
        start, done,
        failed(blocked) {
          off();
          if (blocked) { onVoiceFault(NO_SOUND); return; }
          video.speed();
          if (voice) { read(u, text, video.now, { from }); return; } // âm thanh không phát được: giọng Edge đọc thay
          openOriginal('Có câu không phát được, tạm phát tiếng gốc…');
          tick();
        }
      } });
      return;
    }
    one.voice = edge.say(text, { ...opts, voice, on: {
      start, done,
      slow() { one.slow = true; note.say('Đang chờ giọng đọc của Edge…'); },
      broken(code, heard) {
        off();
        if (one.slow) note.hide();
        if (code === 'not-allowed') { onVoiceFault(NO_SOUND); return; }
        if (!again && !heard) { read(u, text, video.now, { from, again: true }); return; }
        if (++faults >= 3) { onVoiceFault('Mất kết nối giọng đọc của Edge. Kiểm tra mạng rồi bật lại nhé.', { retry: true }); return; }
        video.speed();
        openOriginal('Giọng đọc của Edge đang trục trặc, tạm phát tiếng gốc…');
        tick();
      }
    } });
  }

  function cancelSpeech() {
    if (!cur) return;
    const one = cur;
    cur = null;
    one.voice.stop();
    if (one.slow && !one.started) note.hide();
    video.speed();
  }

  /** Dừng giữa câu: ngưng đọc nhưng nhớ phần chưa đọc để phát tiếp thì đọc nốt */
  function keepRest() {
    if (!cur) return;
    const { u, vi: text, clip, voice: reader } = cur, t = video.now;
    if (clip) {
      const pos = Math.max(clip.a, reader.at - 0.25); // lùi một chút cho khỏi cụt chữ
      rest = clip.z - pos < 0.5 ? null : { u, vi: text, t, clip, pos };
    } else rest = reader.tail ? null : { u, vi: text.slice(reader.at), t };
    cancelSpeech();
  }

  /* ---------- giọng ---------- */

  const ownServer = () => cfg.dubVoice === 'tts' && !!caps.tts;

  /** Tìm giọng đọc được tiếng Việt. Trả false nếu máy không có giọng nào */
  async function canSpeak() {
    voice = voice || await findVoice(cfg.dubEdgeVoice, ownServer() ? 800 : 3000);
    return !!voice || ownServer();
  }

  /** Dùng máy chủ TTS hay giọng Edge, theo cài đặt hiện tại. Đổi cấu hình giữa chừng thì bỏ âm thanh cũ */
  function pickVoice() {
    const rev = ownServer() ? caps.ttsRev || 1 : 0;
    if (rev === serverRev) return;
    if (server) server.stop();
    if (rest && rest.clip) rest = null;
    serverRev = rev;
    server = rev ? createServerVoice({
      send,
      onReady() { if (!over && hold === 'voice') tick(); },
      onTrouble(error, off) {
        if (over || !voice || (serverTold && !off)) return; // không có giọng Edge đọc thay: readNext() tự báo khi tới câu cần đọc
        serverTold = true; // hết lượt theo phút thì cứ lặp lại, báo một lần là đủ
        note.say(`${error} ${off ? 'Đang đọc bằng giọng Edge.' : 'Tạm đọc bằng giọng Edge, lát nữa thử lại.'}`, { ms: 8000, buttons: [settingsBtn('dub')] });
      }
    }) : null;
  }

  /** Phiên đã sẵn sàng: bắt đầu đọc từ chỗ đang xem */
  async function voiceOn() {
    const can = await canSpeak();
    if (over || !want || voiced) return;
    if (!can) { onVoiceFault(NO_VOICE, { settings: 'dub' }); return; }
    voiced = fill = true;
    noHold = false;
    faults = 0;
    status = '';
    pickVoice();
    relocate();
    if (!inAd()) duck();
    onPaint();
    sayStart(v.paused ? 'Đã bật thuyết minh tiếng Việt. Bấm phát video để nghe.' : RUNNING);
    tick();
  }

  /** Ngưng đọc, trả lại tiếng gốc; phụ đề và bản dịch vẫn chạy tiếp */
  function voiceOff() {
    want = false;
    if (voiced) {
      const held = hold;
      cancelSpeech();
      if (server) server.stop();
      voiced = open = serverTold = false;
      server = rest = null;
      serverRev = 0;
      hold = '';
      if (!inAd()) duck();
      note.hide();
      if (held && layer.looking) layer.resumeAfter(); else if (held && !locked) playOn();
    }
    onPaint();
  }

  /* ---------- sự kiện của video ---------- */

  const ON = {
    pause() { if (!hold && !ad && v.paused && !v.ended) keepRest(); },
    play() {
      if (ad || v.paused) return; // vừa phát đã bị dừng lại ngay để chờ: sự kiện tới muộn, không phải người xem bấm
      if (selfPlay) { selfPlay = false; return; }
      layer.end({ resume: false }); // đang tra từ mà người xem bấm phát: thôi tra
      translator.forgive();
      if (hold) { // người xem tự bấm phát trong lúc mình giữ hình: tôn trọng, không giữ nữa
        if (hold !== 'speech') openOriginal();
        hold = '';
        noHold = true;
      }
    },
    seeking() {
      if (ad || inAd()) return;
      layer.end();
      const held = hold;
      cancelSpeech();
      hold = '';
      rest = null;
      fill = true;
      relocate();
      if (open) { open = false; duck(); }
      note.hide();
      translator.dropFar(video.now, lead());
      if (held && !locked) playOn();
    },
    volumechange() {
      if (ad || inAd()) return;
      if (v.muted) cancelSpeech();
      if (!video.volumeChanged()) return;
      if (cur && cur.clip) cur.voice.volume = video.voiceVolume;
      if (!open) duck();
    },
    ratechange() { if (!ad) video.rateChanged(); }
  };

  /* ---------- phụ đề ---------- */

  function paintCaption() {
    if (over || layer.looking) return;
    const line = captionsOff() || inAd() ? null : captionAt(units, video.now);
    layer.show(line, line && cfg.dubCapVi ? viAt(line, vi.get(line.unit.id)) : '');
  }

  /** Danh sách đoạn vừa dài ra (đang nghe dần): giữ nguyên vị trí đang đọc */
  function grow(list) {
    const mark = next ? units[next - 1].s : -1, i = list.findIndex((u) => u.s > mark);
    units = list;
    next = i < 0 ? list.length : i;
  }

  /** Không nghe được tiếng của video: có phụ đề của YouTube thì quay về dùng, không thì dừng */
  function deaf(text, opts) {
    if (kind) onDeaf(text); else onFault(text, opts);
  }

  function listen({ by, saved }) {
    return createEar({
      send, fetchAudio, videoId: id, short, v, by, saved,
      onUnits: (list) => { if (!over) grow(list); },
      onFail(code, error) {
        if (over) return;
        if (code === 'not-english') deaf(kind ? 'Deepgram không nghe ra tiếng Anh trong video này.' : NOT_ENGLISH);
        else deaf(error || 'Không nghe được tiếng của video.', { settings: ['auth', 'no-key', 'credit', 'config', 'notfound'].includes(code) ? 'dub' : '' });
      }
    });
  }

  return {
    id,
    get ready() { return ready; },
    get voiced() { return voiced; },
    get want() { return want; },
    get cfg() { return cfg; },
    get kind() { return kind; },
    /** Lời thoại đang lấy bằng cách nghe tiếng video, không phải từ phụ đề của YouTube */
    get listening() { return !!ear; },
    /** Mép trên của phụ đề, tính từ đáy trình phát; 0 khi chưa hiện */
    get captionTop() { return layer ? layer.top : 0; },
    captionsOff,
    canSpeak,
    noVoice: () => onFault(NO_VOICE, { settings: 'dub' }),

    /** Dữ liệu ban đầu, trước khi có lời thoại */
    configure(d) { cfg = d.settings; caps = d.caps; locked = !!d.pendingQuiz; },

    /** Đã có lời thoại: { units, kind } hoặc { listen, by, saved, kind }. say: điều cần nói với người xem lúc bắt đầu */
    begin(transcript, { title, channel }, say = '') {
      kind = transcript.kind;
      notice = say;
      if (transcript.listen) ear = listen(transcript);
      else units = transcript.units;
      info = { title: String(title || '').slice(0, 200), channel: String(channel || '').slice(0, 100) };
      ready = true;
      onPaint();
      layer = createCaptionLayer({
        v, dictionary, onSize: note.place,
        canOpen: () => !over && !locked && !inAd(),
        onFreeze: keepRest,
        onThaw(resume) { if (hold) holdAt = Date.now(); else if (resume && v.paused) playOn(); },
        onEmpty: () => note.say('Lúc này không có lời thoại nào để dịch.', { ms: 3000 })
      });
      layer.style(cfg);
      for (const [type, fn] of Object.entries(ON)) v.addEventListener(type, fn);
      timer = setInterval(() => { tick(); paintCaption(); }, TICK);
      if (want) { voiceOn(); return; }
      sayStart('Đã bật phụ đề tiếng Việt, đang dịch…');
      tick();
    },

    /** Bật giọng; chưa sẵn sàng thì begin() lo sau */
    voiceOn() {
      want = true;
      onPaint();
      if (ready) voiceOn();
    },
    voiceOff,

    /** Vài mục cài đặt vừa đổi ngay trên trình phát */
    patch(p) { cfg = { ...cfg, ...p }; },
    showCaptions() {
      if (layer) { layer.style(cfg); paintCaption(); }
    },
    /** Tốc độ đọc vừa đổi: câu đang đọc cũng đổi theo ngay, đọc nốt phần còn lại ở tốc độ mới */
    restart() {
      if (!cur || (!cur.clip && cur.voice.tail)) return;
      keepRest();
      tick();
    },
    /** Cài đặt đổi từ nơi khác */
    configChanged(next) {
      cfg = next;
      onPaint();
      if (layer) layer.style(cfg);
      if (ready && !open && !inAd()) duck();
      if (voiced) pickVoice();
      findVoice(cfg.dubEdgeVoice, 0).then((x) => { if (!over && x) voice = x; });
    },
    capsChanged(c) {
      if (!ready) return;
      caps = c;
      if (voiced) pickVoice();
    },
    /** Đang khóa hỏi bài thì ngưng đọc */
    lock(on) {
      locked = on;
      if (on) keepRest(); else if (hold) release();
    },

    /** captions: để phụ đề của YouTube bật hay tắt; bỏ trống thì trả về như trước khi bật */
    stop(captions) {
      if (over) return;
      cancelSpeech();
      const looking = layer ? layer.remove() : false;
      over = true;
      clearInterval(timer);
      translator.stop();
      if (ear) ear.stop();
      if (server) server.stop();
      for (const [type, fn] of Object.entries(ON)) v.removeEventListener(type, fn);
      video.giveBack();
      if ((hold || looking) && id === videoId()) v.play().catch(() => {});
      restoreCc(captions);
    }
  };
}

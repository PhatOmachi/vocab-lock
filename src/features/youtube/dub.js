/* Thuyết minh và phụ đề tiếng Việt cho YouTube: nút VI trên trình phát, bảng công tắc, bật / tắt phiên.
   Phụ đề Anh (hook.js) -> đoạn đọc (core/dub) -> AI dịch ('aiDubBatch') -> giọng vi-VN của Edge hoặc máy chủ TTS của người dùng.
   Video không có phụ đề, hoặc người dùng chọn nghe (dubSource, dubEar), thì ear.js nghe tiếng video rồi thêm dần đoạn đọc. */

import { normSettings } from '../../core/settings/defaults.js';
import { loadCaptions, nativeCaptions } from './hook-client.js';
import { createMenu } from './menu.js';
import { createNote } from './note.js';
import { cc, closeSettingsMenu, controlSlot, isShorts, player, videoEl, videoId } from './page.js';
import { createPlayerButton } from './player-button.js';
import { createSession } from './session.js';
import { EARS, listensTo, readTranscript, skipKinds, sourceHint, sourceOf, sourceOptions, sourcePatch } from './transcript.js';

const LABEL = 'Thuyết minh và phụ đề Việt (Vocab Lock)';
const RATES = [[0, 'Tự động'], ...[0.8, 1, 1.2, 1.4, 1.6, 1.8, 2].map((x) => [x, `${String(x).replace('.', ',')}×`])];

export function createDub({ client, dictionary, findVoice }) {
  let S = null;              // phiên đang chạy
  let stored = normSettings();  // cài đặt đã lưu, để bảng hiện đúng cả khi chưa có phiên nào
  let caps = {};             // tính năng AI nào đã cấu hình
  let shortsCc = false;      // Shorts không có nút CC nên phải hỏi trình phát xem phụ đề của YouTube đang bật hay tắt
  const cfgNow = () => (S ? S.cfg : stored);

  /* ---------- nút, bảng công tắc, dòng trạng thái ---------- */

  const openSettings = (page) => client.send({ type: 'openOptions', page }); // 'dub': thuyết minh, AI dịch, nguồn lời thoại
  const settingsBtn = (page) => ['Mở cài đặt AI', () => { openSettings(page); note.hide(); }];

  /** Dòng trạng thái luôn nằm trên phụ đề và trên bảng công tắc */
  const note = createNote({ clear: () => Math.max(S && S.captionTop ? Math.ceil(S.captionTop) + 12 : 0, menu.top && menu.top + 10) });

  const menu = createMenu({
    rows: [
      { id: 'voice', icon: 'mic', label: 'Thuyết minh tiếng Việt', on: () => !!S && S.want, run: setVoice },
      // Chưa chạy gì thì phụ đề tiếng Anh trên màn hình là của chính YouTube, công tắc này đi theo nó
      { id: 'en', text: 'EN', label: 'Phụ đề tiếng Anh', on: () => (S ? S.cfg.dubCapEn && !S.captionsOff() : isShorts() ? shortsCc : cc.on), run: setEn },
      { id: 'vi', text: 'VI', label: 'Phụ đề tiếng Việt', on: () => !!S && S.cfg.dubCapVi && !S.captionsOff(), run: setVi },
      { id: 'rate', icon: 'clock', label: 'Tốc độ đọc', value: () => cfgNow().dubRate, pick: setReadRate, options: () => RATES,
        hint: () => 'Tự động thì giọng nhanh chậm theo hình. Chọn mức chậm thì video có lúc dừng lại chờ đọc xong.' },
      { id: 'source', icon: 'wave', label: 'Nguồn lời thoại', value: () => sourceOf(cfgNow(), caps), pick: setSource,
        options: () => sourceOptions(caps), hint: () => sourceHint(cfgNow(), caps) },
      { id: 'more', icon: 'sliders', label: 'Cài đặt thuyết minh và phụ đề', run() { menu.close(); openSettings('dub'); } }
    ],
    onSize() { paint(); note.place(); }
  });

  const button = createPlayerButton({
    label: LABEL,
    onClick(byKey) {
      if (menu.isOpen) { menu.close(); return; }
      closeSettingsMenu(); // hai bảng nằm cùng chỗ
      menu.open(player(), button.el, byKey);
      if (isShorts()) setShortsCc();
    }
  });

  function paint() {
    menu.paint();
    const state = !S ? 'off' : !S.ready || S.want !== S.voiced ? 'loading' : S.voiced || (S.cfg.dubCapVi && !S.captionsOff()) ? 'on' : 'off';
    button.paint(state, menu.isOpen);
  }

  const watchCc = new MutationObserver(paint);
  function attachButton() {
    if (!client.isAlive() || !videoId()) return;
    const slot = controlSlot();
    if (!slot || button.isIn(slot)) return;
    button.put(slot);
    watchCc.disconnect();
    if (cc.el) watchCc.observe(cc.el, { attributes: true, attributeFilter: ['aria-pressed'] });
    paint();
  }

  /* ---------- các công tắc ---------- */

  let saved = Promise.resolve(); // chờ ghi xong rồi mới đọc lại cài đặt lúc bắt đầu một phiên
  /** Đổi cài đặt và nhớ cho các video sau */
  function save(patch) {
    stored = { ...stored, ...patch };
    if (S) S.patch(patch);
    saved = client.send({ type: 'patchSettings', patch });
  }

  /** Khung Shorts nhỏ, bảng che gần hết hình: vừa bật xong thì đóng bảng */
  const clearView = () => { if (isShorts()) menu.close(); };

  function setVoice(on) {
    if (on) clearView();
    if (!S) { if (on) start(true); return; }
    if (on) S.voiceOn();
    else if (S.cfg.dubCapVi) S.voiceOff();
    else end();
  }

  /** Bỏ trống thì chỉ xem đang bật hay tắt */
  const setShortsCc = (on) => nativeCaptions(on).then((now) => { shortsCc = now; menu.paint(); return now; });
  const noCaptions = () => note.say('Video này không có phụ đề của YouTube.', { ms: 4000 });

  function setEn(on) {
    save({ dubCapEn: on });
    if (S) { showCaptions(on); return; }
    if (isShorts()) { setShortsCc(on).then((now) => { if (on && !now && !S) noCaptions(); }); return; }
    if (cc.on !== on) cc.click();
    if (on) setTimeout(() => { if (!S && !cc.on) noCaptions(); }, 700);
  }

  function setVi(on) {
    save({ dubCapVi: on });
    if (on) clearView();
    if (!S) { if (on) start(false); return; }
    if (!on && !S.want) end();
    else showCaptions(on);
  }

  function setReadRate(x) {
    const same = !!S && S.cfg.dubRate === x;
    save({ dubRate: x });
    if (S && !same) S.restart();
  }

  /** Đổi nguồn: ghi cài đặt xong thì onStorage() lo việc chuyển phiên đang chạy */
  function setSource(x) {
    const patch = sourcePatch(x, stored, caps);
    if (Object.keys(patch).every((k) => patch[k] === stored[k])) useSource(stored); else save(patch);
    paint();
  }

  /** Phiên đang chạy lấy lời thoại khác với cài đặt cfg, hoặc đang nghe mà đổi bên nghe, thì chạy lại từ chỗ đang xem */
  function useSource(cfg, newEar = false) {
    if (!S || (S.ready && listensTo(cfg.dubSource, S.kind) === S.listening && !(newEar && S.listening))) return;
    const { want } = S;
    stop();
    start(want);
  }

  function showCaptions(on) {
    if (on && S.captionsOff()) cc.click();
    S.showCaptions();
    paint();
  }

  /* ---------- bật / tắt ---------- */

  /**
   * want: bật cả giọng thuyết minh; false: chỉ phụ đề tiếng Việt
   * deaf: lý do vừa không nghe được video này, lần này dùng phụ đề của YouTube
   */
  async function start(want, deaf = '') {
    const v = videoEl(), id = videoId();
    if (!v || !id || S) return;
    const me = S = createSession({
      v, id, want, short: isShorts(), cfg: normSettings({ dubCapVi: !want }), client, note, settingsBtn, dictionary, findVoice,
      onPaint: paint, onGone: () => stop(), onFault: fail, onVoiceFault: voiceFail,
      onDeaf(why) { const now = S.want; stop(); start(now, why); }
    });
    const still = () => S === me;
    paint();
    note.say('Đang lấy lời thoại tiếng Anh…');
    let d = null;
    try { await saved; d = await client.getState(); } catch (e) { /* extension vừa cập nhật */ }
    if (!still()) return;
    if (!d) { fail('Extension vừa cập nhật. Tải lại trang rồi thử lại nhé.'); return; }
    me.configure(d);
    if (!d.caps.llm && !d.caps.dubLlm) { fail('Cần cấu hình AI để dịch lời thoại.', { settings: 'dub' }); return; }
    const ear = d.settings.dubEar, canListen = EARS[ear].ready(d.caps), source = canListen && !deaf ? d.settings.dubSource : 'youtube';
    const [canSpeak, captions] = await Promise.all([!me.want || me.canSpeak(), loadCaptions(id, skipKinds(source))]);
    if (!still()) return;
    if (me.want && !canSpeak && !me.cfg.dubCapVi) { me.noVoice(); return; }
    const t = await readTranscript({ captions, source, ear, videoId: id, canListen, send: client.send, confirm: note.confirm, still });
    if (!still()) return;
    if (!t) stop();
    else if (t.fault) fail(t.fault, t);
    else {
      const missed = !t.listen && listensTo(d.settings.dubSource, t.kind); // muốn nghe mà không nghe được
      me.begin(t, captions, missed ? `${deaf || EARS[ear].missing} Đang dùng phụ đề của YouTube.` : '');
    }
  }

  function stop(captions) {
    if (!S) return;
    const me = S;
    S = null;
    me.stop(captions);
    note.hide();
    paint();
  }

  /** Người xem đã tắt cả giọng lẫn phụ đề Việt. Công tắc tiếng Anh vẫn đứng riêng: đang bật thì phụ đề của YouTube ở lại */
  const end = () => stop(S.cfg.dubCapEn && !S.captionsOff());

  /** Dòng báo lỗi ở lại tới khi người xem đóng, vì lúc đó mắt họ đang ở chỗ khác. settings: trang cài đặt cần mở */
  const sayFault = (text, settings, again) => note.say(text, {
    buttons: [...(settings ? [settingsBtn(settings)] : []), ...(again ? [['Bật lại', again]] : []), ['Đóng', note.hide]]
  });

  /** Lỗi khiến cả giọng lẫn phụ đề Việt không chạy tiếp được */
  function fail(text, { settings = '', retry = false } = {}) {
    if (!S) return;
    const { want } = S;
    stop();
    sayFault(text, settings, retry && (() => start(want)));
  }

  /** Lỗi của riêng giọng đọc: đang có phụ đề Việt thì chỉ tắt giọng */
  function voiceFail(text, { settings = '', retry = false } = {}) {
    if (!S.cfg.dubCapVi) { fail(text, { settings, retry }); return; }
    S.voiceOff();
    sayFault(text, settings, retry && (() => { note.hide(); setVoice(true); }));
  }

  /* ---------- sự kiện của trang ---------- */

  function onStorage(c) {
    const cfg = c.settings && normSettings(c.settings.newValue);
    if (cfg) stored = cfg;
    if (c.aiCaps) caps = c.aiCaps.newValue || {};
    if (!S) { menu.paint(); return; }
    if (c.pendingQuiz) S.lock(!!c.pendingQuiz.newValue);
    if (c.aiCaps) S.capsChanged(caps);
    if (!cfg) return;
    // Tắt phụ đề Việt ở trang cài đặt trong lúc chỉ có phụ đề
    if (!S.want && !cfg.dubCapVi && normSettings(c.settings.oldValue).dubCapVi) { S.patch(cfg); end(); }
    else {
      S.configChanged(cfg);
      const old = normSettings(c.settings.oldValue), newEar = cfg.dubEar !== old.dubEar;
      if (newEar || cfg.dubSource !== old.dubSource) useSource(cfg, newEar);
    }
  }

  client.storage.watch(onStorage);
  client.storage.get(['settings', 'aiCaps']).then((d) => { stored = normSettings(d.settings); caps = d.aiCaps || {}; menu.paint(); }).catch(() => {});
  document.addEventListener('yt-navigate-start', () => { menu.close(); if (S) stop(); else note.hide(); });
  document.addEventListener('yt-navigate-finish', () => { if (S && videoId() !== S.id) stop(); attachButton(); });
  window.addEventListener('pagehide', () => stop());
  attachButton();
  setInterval(() => { if (!document.hidden) attachButton(); }, 1500); // YouTube dựng lại chỗ đặt nút thì gắn lại
}

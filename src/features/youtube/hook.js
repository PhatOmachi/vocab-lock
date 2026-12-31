/* Chạy trong chính trang YouTube (world MAIN): lấy phụ đề mà trình phát tự tải và bật / tắt CC;
   giữ lại phần tiếng trình phát đã nạp sẵn để Deepgram nghe khi cần (chỉ nằm trong bộ nhớ của tab).
   YouTube trả thân rỗng nếu tự gọi link phụ đề, nên phải đọc đúng phản hồi mà trình phát nhận được.
   Trao đổi với hook-client.js bằng CustomEvent trên document, detail là chuỗi JSON. Không giữ logic nào khác ở đây. */

import { makeTrack } from '../../core/dub/audio.js';
import { bufToB64 } from '../../core/util/bytes.js';
import { HOOK } from './hook-client.js';
import { player, videoEl as video } from './page.js';

export function installHook() {
  const MAX = 5e6;
  const bodies = new Map(); // "videoId|kind" -> { lang, kind, body } — chỉ tiếng Anh, giữ 6 bản gần nhất
  const waiters = new Set();
  let prev = null;          // trạng thái CC trước khi bật thuyết minh: { videoId, p: trình phát, on, track }

  const store = (url, xhr) => {
    const u = new URL(url, location.href);
    const lang = u.searchParams.get('lang') || '';
    if (!/^en\b/i.test(lang) || u.searchParams.get('tlang')) return;
    let body = '';
    if (!xhr.responseType || xhr.responseType === 'text') body = xhr.responseText;
    else if (xhr.responseType === 'json') body = JSON.stringify(xhr.response);
    else if (xhr.responseType === 'arraybuffer') body = new TextDecoder().decode(xhr.response);
    if (!body || body.length < 20 || body.length > MAX || body[0] !== '{') return;
    const kind = u.searchParams.get('kind') === 'asr' ? 'asr' : 'manual';
    const key = `${u.searchParams.get('v')}|${kind}`;
    bodies.delete(key);
    bodies.set(key, { lang, kind, body });
    while (bodies.size > 6) bodies.delete(bodies.keys().next().value);
    for (const f of [...waiters]) f();
  };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    if (String(url).includes('/api/timedtext')) {
      this.addEventListener('load', () => { try { store(String(url), this); } catch (e) { /* bỏ qua */ } });
    }
    return open.apply(this, arguments);
  };

  /* ---------- tiếng của video ---------- */
  const tracks = [];            // { ms: MediaSource, sb, track } — giữ 3 nguồn gần nhất (video, quảng cáo, video kế)
  const bySb = new WeakMap();
  if (window.MediaSource && window.SourceBuffer) {
    const add = MediaSource.prototype.addSourceBuffer, append = SourceBuffer.prototype.appendBuffer;
    const abort = SourceBuffer.prototype.abort, change = SourceBuffer.prototype.changeType;
    const watch = (ms, sb, mime) => {
      if (!/^audio\//i.test(mime)) return;
      const old = bySb.get(sb);
      if (old) tracks.splice(tracks.indexOf(old), 1);
      const one = { ms, sb, track: makeTrack(mime, old ? old.track.pieces : []) };
      bySb.set(sb, one);
      tracks.push(one);
      while (tracks.length > 3) bySb.delete(tracks.shift().sb);
    };
    // Luôn gọi hàm gốc và không để lỗi của mình lọt ra ngoài: hỏng phần này thì video vẫn phải phát bình thường
    MediaSource.prototype.addSourceBuffer = function (mime) {
      const sb = add.apply(this, arguments);
      try { watch(this, sb, String(mime)); } catch (e) { /* bỏ qua */ }
      return sb;
    };
    SourceBuffer.prototype.appendBuffer = function (data) {
      let one = null, copy = null, offset = 0;
      try {
        one = bySb.get(this);
        if (one) {
          copy = data instanceof ArrayBuffer ? new Uint8Array(data.slice(0)) : new Uint8Array(data.buffer, data.byteOffset, data.byteLength).slice();
          offset = this.timestampOffset * 1000;
        }
      } catch (e) { one = null; }
      const r = append.apply(this, arguments); // ném lỗi thì không ghi lại mẩu này
      if (one) try { const v = video(); one.track.push(copy, offset, v ? v.currentTime * 1000 : 0); } catch (e) { one.track.cut(); }
      return r;
    };
    SourceBuffer.prototype.abort = function () {
      try { const one = bySb.get(this); if (one) one.track.cut(); } catch (e) { /* bỏ qua */ }
      return abort.apply(this, arguments);
    };
    if (change) SourceBuffer.prototype.changeType = function (mime) {
      const r = change.apply(this, arguments);
      try { const one = bySb.get(this); if (one) watch(one.ms, this, String(mime)); } catch (e) { /* bỏ qua */ }
      return r;
    };
  }

  /** Trả đoạn tiếng liền mạch từ mốc from (ms) mà trình phát đã nạp */
  function audio(m) {
    const v = video();
    const one = v && [...tracks].reverse().find((x) => x.ms.readyState !== 'closed' && Math.abs(x.ms.duration - v.duration) < 1);
    const got = one && one.track.pick(Number(m.from), Number(m.to));
    const out = { videoId: m.videoId, n: m.n, status: got ? 'ok' : 'none', seen: !!one };
    if (got) Object.assign(out, { t0: got.t0, t1: got.t1, stop: got.stop, b64: bufToB64(got.data) });
    document.dispatchEvent(new CustomEvent(HOOK.audio, { detail: JSON.stringify(out) }));
  }

  const reply = (o) => document.dispatchEvent(new CustomEvent(HOOK.data, { detail: JSON.stringify(o) }));
  const waitFor = (test, ms) => new Promise((resolve) => {
    const done = (v) => { waiters.delete(check); clearInterval(timer); clearTimeout(end); resolve(v); };
    const check = () => { let v = null; try { v = test(); } catch (e) { v = null; } if (v) done(v); };
    const timer = setInterval(check, 200);
    const end = setTimeout(() => done(null), ms);
    waiters.add(check);
    check();
  });

  async function load(videoId, skip) {
    const resp = await waitFor(() => {
      const r = player().getPlayerResponse();
      return r && r.videoDetails && r.videoDetails.videoId === videoId ? r : null;
    }, 6000);
    const p = player();
    if (!resp || !p) return reply({ videoId, status: 'timeout' });
    const info = {
      videoId, title: String(resp.videoDetails.title || ''), channel: String(resp.videoDetails.author || ''),
      live: !!(resp.videoDetails.isLive || (resp.playabilityStatus && resp.playabilityStatus.liveStreamability))
    };
    const list = ((resp.captions || {}).playerCaptionsTracklistRenderer || {}).captionTracks || [];
    if (!list.length) return reply({ ...info, status: 'no-captions' });
    const en = list.filter((t) => /^en\b/i.test(t.languageCode || ''));
    const track = en.find((t) => t.kind !== 'asr') || en[0];
    if (!track) return reply({ ...info, status: 'no-english', asr: String((list.find((t) => t.kind === 'asr') || {}).languageCode || '') });

    const kind = track.kind === 'asr' ? 'asr' : 'manual';
    if (skip.includes(kind)) return reply({ ...info, status: 'skipped', kind });
    const got = () => bodies.get(`${videoId}|${kind}`);
    let cur = null;
    try { cur = p.getOption('captions', 'track'); } catch (e) { /* mô-đun phụ đề chưa nạp */ }
    if (!prev || prev.videoId !== videoId) {
      prev = { videoId, p, on: !!(p.isSubtitlesOn && p.isSubtitlesOn()), track: cur && cur.languageCode ? cur : null };
    }
    const show = () => {
      try { p.loadModule('captions'); } catch (e) { /* bỏ qua */ }
      try { if (p.isSubtitlesOn && !p.isSubtitlesOn()) p.toggleSubtitlesOn(); } catch (e) { /* bỏ qua */ }
      try { p.setOption('captions', 'track', { languageCode: track.languageCode, kind: track.kind || '', vss_id: track.vssId }); } catch (e) { /* bỏ qua */ }
    };
    show();
    let hit = await waitFor(got, 3500);
    if (!hit) {
      // Trình phát có thể đã tải phụ đề trước khi móc kịp gắn: tắt rồi bật lại để nó tải lần nữa
      try { p.unloadModule('captions'); } catch (e) { /* bỏ qua */ }
      await new Promise((r) => setTimeout(r, 300));
      show();
      hit = await waitFor(got, 4500);
    }
    reply(hit ? { ...info, status: 'ok', kind, body: hit.body } : { ...info, status: 'timeout' });
  }

  /** on: người xem muốn phụ đề của YouTube bật hay tắt; bỏ trống thì trả về như trước khi mình đụng vào */
  function restoreCc(on) {
    const was = prev;
    prev = null;
    if (!was) return;
    const { p } = was; // trang có thể vừa đổi giữa Shorts và trang xem
    try {
      const now = !!(p.isSubtitlesOn && p.isSubtitlesOn()), want = typeof on === 'boolean' ? on : was.on;
      if (want !== now) p.toggleSubtitles();
      if (want && was.track) p.setOption('captions', 'track', was.track);
    } catch (e) { /* bỏ qua */ }
  }

  /** Bật / tắt theo ý người xem (bỏ trống thì để nguyên), rồi báo lại trạng thái */
  function captions(on) {
    const p = player(), isOn = () => !!(p && p.isSubtitlesOn && p.isSubtitlesOn());
    if (typeof on === 'boolean' && p && on !== isOn()) p.toggleSubtitles();
    document.dispatchEvent(new CustomEvent(HOOK.cc, { detail: JSON.stringify({ on: isOn() }) }));
  }

  document.addEventListener(HOOK.cmd, (e) => {
    let m = null;
    try { m = JSON.parse(e.detail); } catch (err) { return; }
    if (!m) return;
    if (m.cmd === 'load' && /^[\w-]{6,20}$/.test(m.videoId)) load(m.videoId, m.skip || []).catch(() => reply({ videoId: m.videoId, status: 'timeout' }));
    else if (m.cmd === 'restoreCc') restoreCc(m.on);
    else if (m.cmd === 'cc') { try { captions(m.on); } catch (err) { /* bên hỏi tự hết giờ */ } }
    else if (m.cmd === 'audio') { try { audio(m); } catch (err) { /* bên hỏi tự hết giờ */ } }
  });
}

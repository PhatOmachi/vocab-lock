/* Vocab Lock – Thuyết minh YouTube cho video không có phụ đề: nghe trước phần tiếng trình phát đã nạp sẵn.
   Tiếng (yt-hook.js) -> giải mã, cắt ở chỗ lặng (dub-audio.js) -> Deepgram (background, 'dubListen') -> đoạn đọc (dub-core.js). */
var VLEAR = (() => {
  const FIRST = 12000;   // khúc đầu ngắn để có tiếng sớm (ms)
  const CHUNK = 30000;   // các khúc sau
  const AHEAD = 75000;   // nghe trước tối đa bao xa so với chỗ đang xem
  const SOON = 8000;     // còn dưới ngần này là sắp cần tới
  const EDGE = 30;       // sai số khi so mốc

  /**
   * v: thẻ video; saved: các vùng đã nghe lần trước [[a, b, [[s, d, en, [mốc từng từ, tính từ s]]...]]...]
   * onUnits(units): danh sách đoạn thay đổi; onFail(code, error): không nghe tiếp được
   */
  function create({ videoId, v, saved = [], onUnits, onFail }) {
    let ids = 0, busy = false, dead = false, english = false, seq = 0, fails = 0, waitUntil = 0, dryAt = 0, saveTimer = 0;
    // Mỗi vùng: đã nghe liền mạch từ a tới b; tail là lời chưa trọn câu ở cuối vùng
    const regions = [];
    const unit = (s, d, en, w) => ({ id: ++ids, s, d, en, w, max: Math.min(700, VLDUB.charBudget(d - VLDUB.innerStops(en) * VLDUB.PAUSE)) });
    for (const r of Array.isArray(saved) ? saved : []) {
      if (!Array.isArray(r) || !(r[1] > r[0]) || !Array.isArray(r[2])) continue;
      if (r[2].length) english = true;
      regions.push({ a: r[0], b: r[1], tail: [], units: r[2].filter((u) => Array.isArray(u) && u[1] > 0 && typeof u[2] === 'string').map((u) => unit(u[0], u[1], u[2].slice(0, 800), Array.isArray(u[3]) ? u[3].map((x) => u[0] + x) : undefined)) });
    }

    const total = () => (Number.isFinite(v.duration) ? v.duration * 1000 : Infinity);
    const at = (t) => regions.find((r) => r.a - EDGE <= t && t < r.b);
    const publish = () => onUnits(regions.flatMap((r) => r.units).sort((x, y) => x.s - y.s));

    /** Mốc đầu tiên chưa nghe, tính từ chỗ đang xem, và mốc phải dừng (đầu vùng kế đã nghe hoặc hết video) */
    function nextGap(now) {
      let from = now;
      for (let r = at(from); r; r = at(from)) from = r.b;
      const wall = Math.min(total(), ...regions.filter((r) => r.a > from).map((r) => r.a));
      return { from, wall };
    }

    function settle(r, all) {
      const got = VLDUB.settle(r.tail, r.b, all);
      r.tail = got.rest;
      if (!got.units.length) return;
      r.units.push(...got.units.map((u) => unit(u.s, u.d, u.en, u.w)));
      publish();
      save();
    }

    /** Lưu phần đã chia đoạn; đuôi chưa trọn câu thì lần sau nghe lại từ đó */
    function save() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(flush, 2500);
    }
    function flush() {
      if (!saveTimer) return;
      clearTimeout(saveTimer);
      saveTimer = 0;
      const out = regions.map((r) => [Math.round(r.a), Math.round(r.tail.length ? r.tail[0].s : r.b), r.units.map((u) => [u.s, Math.round(u.d * 100) / 100, u.en, ...(u.w ? [u.w.map((x) => x - u.s)] : [])])]).filter((r) => r[1] > r[0]);
      send({ type: 'dubHeardSave', videoId, regions: out }).catch(() => {});
    }

    const send = (m) => new Promise((resolve, reject) => {
      try { chrome.runtime.sendMessage(m, (r) => { const e = chrome.runtime.lastError; if (e) reject(new Error(e.message)); else resolve(r || {}); }); } catch (e) { reject(e); }
    });

    function fetchAudio(from, to) {
      const n = ++seq;
      return new Promise((resolve) => {
        const done = (r) => { clearTimeout(timer); document.removeEventListener('vl-dub-audio', on); resolve(r); };
        const on = (e) => {
          let m = null;
          try { if (String(e.detail).length < 2e7) m = JSON.parse(e.detail); } catch (err) { return; }
          if (m && m.n === n && m.videoId === videoId) done(m);
        };
        const timer = setTimeout(() => done({ status: 'none' }), 3000);
        document.addEventListener('vl-dub-audio', on);
        document.dispatchEvent(new CustomEvent('vl-dub-cmd', { detail: JSON.stringify({ cmd: 'audio', videoId, n, from, to }) }));
      });
    }

    async function decode(b64) {
      const buf = await new OfflineAudioContext(1, 1, VLAUD.SR).decodeAudioData(VLAUD.fromB64(b64).buffer);
      const out = new Float32Array(buf.getChannelData(0));
      if (buf.numberOfChannels > 1) { const r = buf.getChannelData(1); for (let i = 0; i < out.length; i++) out[i] = (out[i] + r[i]) / 2; }
      return out;
    }

    /** Nghe một khúc bắt đầu từ from. Trả false nếu trình phát chưa nạp đủ tiếng */
    async function hear(from, wall, now) {
      const soon = from - now < SOON, want = soon ? FIRST : CHUNK;
      const got = await fetchAudio(from, Math.min(wall, from + want));
      if (dead || got.status !== 'ok' || typeof got.b64 !== 'string' || !(got.t1 > from) || !(got.t0 <= from + 100)) return false;
      const end = Math.min(got.t1, wall), len = end - from;
      const last = got.stop || end >= wall - 400;                     // phía sau không còn gì để chờ
      if (!last && len < (soon ? 3000 : from - now > 25000 ? CHUNK * 0.8 : 9000)) return false;
      const all = await decode(got.b64);
      const k = (ms) => Math.round((ms / 1000) * VLAUD.SR);
      const head = k(Math.max(0, from - got.t0)), tail = Math.min(all.length, head + k(Math.min(len, want)));
      const whole = last && len <= want;
      const cut = whole ? tail : VLAUD.quietest(all, tail - k(Math.min(4000, len * 0.4)), tail);
      const pcm = all.subarray(head, cut);
      if (pcm.length < VLAUD.SR * 0.3 && !whole) return false;
      // Tới sát ranh giới thì tính luôn là nghe hết, khỏi để lại khe hở vài trăm ms không bao giờ có tiếng
      const b = whole ? (wall - end <= 400 ? wall : end) : from + (pcm.length / VLAUD.SR) * 1000;

      let words = [];
      if (pcm.length >= VLAUD.SR * 0.3 && !VLAUD.silent(pcm)) {
        const r = await send({ type: 'dubListen', wav: VLAUD.toB64(VLAUD.wav(pcm)), detect: !english });
        if (dead) return true;
        if (!r.ok) throw Object.assign(new Error(r.error || 'Deepgram lỗi.'), { code: r.code });
        words = (Array.isArray(r.words) ? r.words : []).filter((w) => w && typeof w.t === 'string' && Number.isFinite(w.s)).map((w) => ({ t: w.t, s: Math.round(from + w.s) }));
        if (!english && words.length >= 5) {
          if (/^en/i.test(r.lang || 'en')) english = true;
          else if (r.sure >= 0.6) throw Object.assign(new Error('not-english'), { code: 'not-english' });
          else words = []; // nghe chưa rõ tiếng gì: bỏ qua khúc này, dò tiếp khúc sau
        }
      }
      fails = 0;
      let r = regions.find((x) => Math.abs(x.b - from) < EDGE);
      if (!r) { r = { a: from, b: from, tail: [], units: [] }; regions.push(r); regions.sort((x, y) => x.a - y.a); }
      r.b = b;
      r.tail.push(...words);
      settle(r, whole);
      save();
      return true;
    }

    async function run(now) {
      const { from, wall } = nextGap(now);
      if (from >= total() - 400 || from - now > AHEAD) return;
      busy = true;
      try {
        if (await hear(from, wall, now)) dryAt = 0;
        else {
          waitUntil = Date.now() + 500;
          if (from - now < 1000) dryAt = dryAt || Date.now(); else dryAt = 0;
        }
      } catch (e) {
        if (dead) return;
        if (['auth', 'no-key', 'credit', 'not-english'].includes(e.code) || ++fails >= 3) return onFail(e.code || 'network', e.message);
        waitUntil = Date.now() + 1500 * fails;
      } finally { busy = false; }
    }

    if (regions.length) setTimeout(() => { if (!dead) publish(); }, 0);
    return {
      /** Gọi đều trong lúc xem: nghe tiếp nếu cần, chốt phần đuôi khi sắp phát tới */
      step(now) {
        if (dead) return;
        const r = at(now);
        if (r && r.tail.length && r.tail[0].s - now < (busy ? 4000 : 10000)) {
          const more = r.b < total() - 400 && !regions.some((x) => x !== r && Math.abs(x.a - r.b) < EDGE);
          if (!more || r.tail[0].s - now < 4000) settle(r, true);
        }
        if (!busy && Date.now() >= waitUntil) run(now);
      },
      /** Đã biết hết lời quanh mốc này chưa */
      ready(now) { const r = at(now); return now >= total() - 400 || (!!r && !(r.tail.length && r.tail[0].s <= now + 300)); },
      /** Chờ tiếng ở chỗ đang xem quá lâu mà trình phát không đưa */
      get dry() { return dryAt ? Date.now() - dryAt : 0; },
      stop() { dead = true; flush(); }
    };
  }

  return { create };
})();

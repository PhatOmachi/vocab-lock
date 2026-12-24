/* Vocab Lock – Thuyết minh YouTube: xử lý tiếng của video (hàm thuần, không chạm DOM, không gọi mạng).
   Dùng ở cả hai phía: yt-hook.js (tách dòng byte trình phát nạp) và dub-listen.js (chọn chỗ cắt, đóng gói WAV). */
var VLAUD = (() => {
  const SR = 16000;           // Deepgram nghe tốt ở 16 kHz, một kênh
  const KEEP = 6e6;           // giữ tối đa chừng này byte tiếng đã nén (khoảng 6 phút)
  const JOIN = 80;            // hai khúc cách nhau dưới ngần này ms coi như liền nhau

  const concat = (parts) => {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) { out.set(p, at); at += p.length; }
    return out;
  };

  const same = (a, b) => a === b || (a.length === b.length && a.every((x, i) => x.length === b[i].length && x.every((v, k) => v === b[i][k])));

  /* ---------- WebM (Opus) ---------- */

  /** Đọc một số EBML tại p: [giá trị, số byte, kích thước không rõ]; null nếu thiếu dữ liệu, false nếu sai định dạng */
  function vint(b, p, keepMark) {
    if (p >= b.length) return null;
    let n = 1;
    while (n <= 8 && !(b[p] & (0x80 >> (n - 1)))) n++;
    if (n > 8) return false;
    if (p + n > b.length) return null;
    let v = keepMark ? b[p] : b[p] & (0xff >> n), ones = !keepMark && v === (0xff >> n);
    for (let i = 1; i < n; i++) { v = v * 256 + b[p + i]; if (b[p + i] !== 255) ones = false; }
    return [v, n, ones];
  }

  /** Mốc đầu và cuối (ms) của một Cluster hoàn chỉnh */
  function clusterSpan(b, p, z) {
    let t = 0, last = 0;
    while (p < z) {
      const id = vint(b, p, true), size = id && vint(b, p + id[1]);
      if (!id || !size) break;
      const h = p + id[1] + size[1];
      if (id[0] === 0xE7) { t = 0; for (let i = 0; i < size[0]; i++) t = t * 256 + b[h + i]; }
      let blk = id[0] === 0xA3 ? h : -1;
      if (id[0] === 0xA0) { const bi = vint(b, h, true), bs = bi && vint(b, h + bi[1]); if (bi && bs && bi[0] === 0xA1) blk = h + bi[1] + bs[1]; }
      if (blk >= 0) { const tr = vint(b, blk); if (tr) last = Math.max(last, ((b[blk + tr[1]] << 8) | b[blk + tr[1] + 1]) << 16 >> 16); }
      p = h + size[0];
    }
    return { t, end: t + last + 20 }; // gói Opus của YouTube dài 20 ms
  }

  function stepWebm(s, b, out) {
    let p = 0;
    for (;;) {
      const id = vint(b, p, true);
      if (id === null) break;
      const size = id && vint(b, p + id[1]);
      if (size === null) break;
      if (!id || !size) return b.length; // lạc nhịp: bỏ, chờ lần nạp sau bắt đầu ở đầu khúc
      const h = p + id[1] + size[1];
      if (id[0] === 0x1A45DFA3) s.init = [];
      if (id[0] === 0x18538067) { s.init.push(b.slice(p, h)); p = h; continue; }
      if (size[2]) return b.length;
      if (h + size[0] > b.length) { s.need = h + size[0] - p; break; }
      const z = h + size[0];
      if (id[0] === 0x1F43B675) out.push({ ...clusterSpan(b, h, z), data: b.slice(p, z) });
      else s.init.push(b.slice(p, z));
      p = z;
    }
    return p;
  }

  /* ---------- MP4 (AAC) ---------- */

  const u32 = (b, p) => ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0;
  const name = (b, p) => String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
  /** Tìm hộp theo đường dẫn, trả vị trí nội dung (sau 8 byte đầu hộp) hoặc -1 */
  function box(b, a, z, path) {
    for (let p = a; p + 8 <= z;) {
      const n = u32(b, p);
      if (n < 8) return -1;
      if (name(b, p + 4) === path[0]) return path.length === 1 ? p + 8 : box(b, p + 8, Math.min(z, p + n), path.slice(1));
      p += n;
    }
    return -1;
  }

  function moofSpan(b, scale, trexDur) {
    const tfdt = box(b, 0, b.length, ['moof', 'traf', 'tfdt']), tfhd = box(b, 0, b.length, ['moof', 'traf', 'tfhd']), trun = box(b, 0, b.length, ['moof', 'traf', 'trun']);
    if (tfdt < 0 || trun < 0 || !scale) return null;
    const t = b[tfdt] ? u32(b, tfdt + 4) * 4294967296 + u32(b, tfdt + 8) : u32(b, tfdt + 4);
    let dur = trexDur;
    if (tfhd >= 0) {
      const f = u32(b, tfhd) & 0xffffff;
      if (f & 8) dur = u32(b, tfhd + 8 + (f & 1 ? 8 : 0) + (f & 2 ? 4 : 0));
    }
    const f = u32(b, trun) & 0xffffff, n = u32(b, trun + 4);
    let sum = n * dur;
    if (f & 0x100) {
      const step = [0x100, 0x200, 0x400, 0x800].reduce((k, x) => k + (f & x ? 4 : 0), 0);
      let p = trun + 8 + (f & 1 ? 4 : 0) + (f & 4 ? 4 : 0);
      sum = 0;
      for (let i = 0; i < n && p + 4 <= b.length; i++, p += step) sum += u32(b, p);
    }
    return { t: (t / scale) * 1000, end: ((t + sum) / scale) * 1000 };
  }

  function stepMp4(s, b, out) {
    let p = 0;
    while (p + 8 <= b.length) {
      const n = u32(b, p), k = name(b, p + 4);
      if (n < 8 || !/^[a-zA-Z0-9 ]{4}$/.test(k)) return b.length;
      if (p + n > b.length) { s.need = n; break; }
      const one = b.slice(p, p + n);
      if (k === 'ftyp') { s.init = [one]; s.moof = null; }
      else if (k === 'moov') {
        s.init.push(one);
        const md = box(one, 0, one.length, ['moov', 'trak', 'mdia', 'mdhd']), tx = box(one, 0, one.length, ['moov', 'mvex', 'trex']);
        s.scale = md < 0 ? 0 : u32(one, md + (one[md] ? 20 : 12));
        s.trex = tx < 0 ? 0 : u32(one, tx + 12);
      } else if (k === 'moof') s.moof = one;
      else if (k === 'mdat' && s.moof) {
        const span = moofSpan(s.moof, s.scale, s.trex);
        if (span) out.push({ ...span, data: concat([s.moof, one]) });
        s.moof = null;
      }
      p += n;
    }
    return p;
  }

  /**
   * Gom dòng byte của một SourceBuffer tiếng thành các khúc độc lập { t, end (ms), init, data }.
   * push() nhận mẩu bất kỳ, không cần khớp ranh giới khúc. old: các khúc giữ lại khi trình phát đổi định dạng. cut() gọi khi trình phát abort() giữa chừng.
   */
  function makeTrack(mime, old = []) {
    const s = { init: [], need: 0, moof: null, scale: 0, trex: 0 };
    const step = /mp4/i.test(mime) ? stepMp4 : stepWebm;
    let parts = [], have = 0, pieces = old;
    return {
      get pieces() { return pieces; },
      cut() { parts = []; have = 0; s.need = 0; s.moof = null; },
      push(u8, offset = 0, now = 0) {
        parts.push(u8);
        have += u8.length;
        if (have < s.need) return;
        s.need = 0;
        const b = parts.length === 1 ? parts[0] : concat(parts), out = [];
        const used = step(s, b, out);
        const rest = b.slice(used);
        parts = rest.length ? [rest] : [];
        have = rest.length;
        for (const x of out) {
          const init = s.init;
          const one = { t: x.t + offset, end: x.end + offset, init, data: x.data };
          pieces = pieces.filter((q) => Math.abs(q.t - one.t) > 500); // nạp lại cùng chỗ (đổi chất lượng): lấy bản mới
          pieces.push(one);
        }
        if (!out.length) return;
        pieces.sort((a, z) => a.t - z.t);
        for (let sum = pieces.reduce((n, q) => n + q.data.length, 0); sum > KEEP && pieces.length > 1;) {
          const far = Math.abs(pieces[0].t - now) > Math.abs(pieces[pieces.length - 1].t - now) ? 0 : pieces.length - 1;
          sum -= pieces.splice(far, 1)[0].data.length;
        }
      },
      /** Tiếng liền mạch từ khúc chứa mốc from tới khi phủ mốc to: { t0, t1, stop, data } hoặc null */
      pick(from, to) {
        let i = pieces.findIndex((q) => q.t <= from + JOIN && q.end > from + JOIN);
        if (i < 0) return null;
        const run = [pieces[i]];
        let stop = false; // khúc kế liền nhau nhưng khác chất lượng: phải giải mã riêng
        for (let nx = pieces[++i]; run[run.length - 1].end < to && nx && Math.abs(nx.t - run[run.length - 1].end) < JOIN; nx = pieces[++i]) {
          if (!same(nx.init, run[0].init)) { stop = true; break; }
          run.push(nx);
        }
        return { t0: run[0].t, t1: run[run.length - 1].end, stop, data: concat([...run[0].init, ...run.map((q) => q.data)]) };
      }
    };
  }

  /* ---------- PCM ---------- */

  /** Chỗ lặng nhất trong [lo, hi] (chỉ số mẫu) để cắt mà không đứt giữa từ */
  function quietest(pcm, lo, hi) {
    const w = SR * 0.16 | 0, hop = SR * 0.02 | 0;
    let best = hi, low = Infinity;
    for (let a = Math.max(0, lo); a + w <= Math.min(hi, pcm.length); a += hop) {
      let e = 0;
      for (let i = a; i < a + w; i += 4) e += pcm[i] * pcm[i];
      if (e <= low) { low = e; best = a + (w >> 1); } // bằng nhau thì lấy chỗ sau cho khúc dài hơn
    }
    return best;
  }

  /** Cả khúc gần như im lặng thì khỏi gửi đi nghe */
  function silent(pcm) {
    const w = SR * 0.1 | 0;
    for (let a = 0; a < pcm.length; a += w) {
      let e = 0, n = 0;
      for (let i = a; i < Math.min(pcm.length, a + w); i += 2) { e += pcm[i] * pcm[i]; n++; }
      if (n && Math.sqrt(e / n) > 0.004) return false;
    }
    return true;
  }

  /** Phần có tiếng: [giây bắt đầu, giây kết thúc], null nếu im lặng. Máy chủ TTS hay chừa khoảng lặng ở hai đầu */
  function voiced(pcm) {
    const w = SR * 0.02 | 0;
    let a = -1, z = -1;
    for (let p = 0; p < pcm.length; p += w) {
      let e = 0, n = 0;
      for (let i = p; i < Math.min(pcm.length, p + w); i++) { e += pcm[i] * pcm[i]; n++; }
      if (Math.sqrt(e / n) > 0.008) { if (a < 0) a = p; z = p + n; }
    }
    return a < 0 ? null : [Math.max(0, a / SR - 0.04), Math.min(pcm.length / SR, z / SR + 0.1)];
  }

  /** Float32 -1..1, 16 kHz một kênh -> file WAV 16 bit */
  function wav(pcm) {
    const out = new DataView(new ArrayBuffer(44 + pcm.length * 2));
    const str = (p, t) => { for (let i = 0; i < t.length; i++) out.setUint8(p + i, t.charCodeAt(i)); };
    str(0, 'RIFF'); out.setUint32(4, 36 + pcm.length * 2, true); str(8, 'WAVEfmt ');
    out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
    out.setUint32(24, SR, true); out.setUint32(28, SR * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
    str(36, 'data'); out.setUint32(40, pcm.length * 2, true);
    for (let i = 0; i < pcm.length; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 32767, true);
    return new Uint8Array(out.buffer);
  }

  function toB64(u8) {
    let s = '';
    for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
    return btoa(s);
  }
  const fromB64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));

  return { SR, makeTrack, quietest, silent, voiced, wav, toB64, fromB64 };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = VLAUD;

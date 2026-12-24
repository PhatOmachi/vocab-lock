/* Lời thoại: đọc phụ đề của YouTube và gom thành từng đoạn để dịch, đọc */

import { CPS, PAUSE, innerStops } from './speech-plan.js';

const SPACE = /[\s\u200b]+/;

export const STOP = /[.?!…]["'”’)]*$/;     // hết câu
export const CLAUSE = /[,;:–—]["'”’)]*$/;  // hết một vế

/**
 * Phụ đề json3 của YouTube -> [{ t: từ, s: mili giây }], đã sắp theo thời gian.
 * Phụ đề tự động có mốc từng từ; phụ đề do kênh làm thì chia thời lượng dòng theo số ký tự.
 */
export function parseJson3(body) {
  let j = body;
  if (typeof body === 'string') { try { j = JSON.parse(body); } catch (e) { return []; } }
  const events = j && Array.isArray(j.events) ? j.events.slice(0, 50000) : [];
  const out = [];
  const push = (text, s) => { if (/[\p{L}\p{N}]/u.test(text)) out.push({ t: text.slice(0, 80), s: Math.round(s) }); };
  for (const e of events) {
    if (!e || !Array.isArray(e.segs) || e.aAppend) continue;
    const t0 = Number(e.tStartMs);
    if (!Number.isFinite(t0) || t0 < 0) continue;
    const segs = e.segs.map((g) => ({ t: String((g && g.utf8) || ''), o: Number(g && g.tOffsetMs) || 0 }));
    if (segs.some((g) => g.o > 0)) {
      for (const g of segs) {
        if (/^\s*\[.*\]\s*$/.test(g.t)) continue; // [Music], [Applause]
        for (const w of g.t.replace(/>>+/g, ' ').split(SPACE)) push(w, t0 + g.o);
      }
      continue;
    }
    const full = segs.map((g) => g.t).join('').replace(/\[[^\]]*\]|[♪♫]|>>+/g, ' ');
    const words = full.split(SPACE).filter(Boolean);
    const total = words.reduce((n, w) => n + w.length + 1, 0) || 1;
    const dur = Math.max(0, Number(e.dDurationMs) || 0);
    let at = 0;
    for (const w of words) { push(w, t0 + (dur * at) / total); at += w.length + 1; }
  }
  return out.sort((a, b) => a.s - b.s);
}

/** Số ký tự tiếng Việt nên có cho một đoạn dài d giây (giọng còn tăng tốc được nên cho dư 15%) */
export function charBudget(d, cps = CPS) {
  return Math.max(12, Math.floor(Math.max(0, d - PAUSE) * cps * 1.15));
}

/**
 * Gộp từ thành đoạn đọc. s = mốc bắt đầu (ms), d = số giây tới đoạn kế, w = mốc bắt đầu của từng từ (ms).
 * Ưu tiên ngắt ở cuối câu; câu dài thì ngắt ở dấu phẩy; không có dấu câu thì ngắt ở chỗ nghỉ dài nhất.
 * Dài nhất khoảng 13,5 giây. until (ms): mốc hết lời, dùng tính độ dài đoạn cuối.
 */
export function buildUnits(words, until) {
  const list = Array.isArray(words) ? words : [];
  const end = list.map((w, i) => (i + 1 < list.length ? list[i + 1].s : w.s + 1500)); // hết từ i = lúc từ kế bắt đầu
  const stopAt = new Array(list.length + 1).fill(Infinity); // lúc câu chứa từ i kết thúc
  for (let i = list.length - 1; i >= 0; i--) stopAt[i] = STOP.test(list[i].t) ? end[i] : stopAt[i + 1];

  const units = [];
  let a = 0; // từ đầu tiên của đoạn đang gộp
  const flush = (to) => {
    if (to < a) return;
    const part = list.slice(a, to + 1);
    units.push({ id: units.length + 1, s: list[a].s, en: part.map((w) => w.t).join(' ').slice(0, 800), w: part.map((w) => w.s) });
    a = to + 1;
  };
  /** Chỗ ngắt đỡ gượng nhất khi câu quá dài: khoảng nghỉ lớn nhất trong nửa sau của đoạn */
  const softest = (to) => {
    let best = to, top = -1;
    for (let k = a; k <= to; k++) {
      const d = end[k] - list[a].s;
      if (d < 6000 || d > 12000) continue;
      const score = end[k] - list[k].s + (CLAUSE.test(list[k].t) ? 400 : 0);
      if (score >= top) { top = score; best = k; }
    }
    return best;
  };
  list.forEach((w, i) => {
    const gap = end[i] - w.s, d = end[i] - list[a].s;
    if (STOP.test(w.t)) { if (d > 4500 || (d > 1500 && gap > 900)) flush(i); return; }
    const rest = stopAt[i + 1] - end[i];     // còn bao lâu nữa mới hết câu
    const near = d + rest <= 13500;          // sắp hết câu: chờ luôn cho trọn câu
    if ((gap > 2500 && d > 1500)
      || (CLAUSE.test(w.t) && d > 5500 && rest > 3000)
      || (near ? gap > 1200 && d > 5000 && rest > 2000 : (d > 5000 && gap > 650) || (d > 8000 && gap > 400))) flush(i);
    else if (!near && d > 12000) flush(softest(i));
  });
  flush(list.length - 1);
  units.forEach((u, i) => {
    const next = units[i + 1] ? units[i + 1].s : until > u.s ? until : u.s + 5000;
    u.d = Math.max(0.3, (next - u.s) / 1000);
    u.max = Math.min(700, charBudget(u.d - innerStops(u.en) * PAUSE)); // giọng cũng nghỉ sau mỗi câu bên trong
  });
  return units;
}

/**
 * Lời nghe được dần dần (Deepgram): lấy ra các đoạn đã chắc chắn, phần đuôi chưa trọn câu để lại chờ lời kế.
 * words: lời chưa chia đoạn; heard: đã nghe tới mốc nào (ms); all: lấy hết, không chờ nữa.
 * Trả { units, rest }.
 */
export function settle(words, heard, all) {
  if (!words.length) return { units: [], rest: [] };
  if (all) return { units: buildUnits(words, heard), rest: [] };
  let k = words.length - 1;
  while (k >= 0 && !STOP.test(words[k].t)) k--;
  let n = k + 1;                                       // số từ tới hết câu trọn vẹn cuối cùng
  const whole = n > 0;
  if (!whole) { if (heard - words[0].s < 16000) return { units: [], rest: words }; n = words.length; }
  const units = buildUnits(words.slice(0, n), words[n] ? words[n].s : heard);
  const last = units[units.length - 1];
  // Đoạn cuối còn ngắn thì để dành gộp với câu sau; không có dấu câu thì đoạn cuối luôn là phần dở
  if (!whole || last.d < 4.5) { units.pop(); n -= last.en.split(' ').length; }
  const rest = words.slice(n);
  // Sau câu trọn vẹn là một tràng dài không dấu câu: chia tiếp tràng đó
  if (whole && units.length && rest.length && heard - rest[0].s >= 16000) { const more = settle(rest, heard); return { units: units.concat(more.units), rest: more.rest }; }
  return { units, rest };
}

/** Số đoạn đã bắt đầu tính tới mốc t (ms) */
export function begun(units, t) {
  let a = 0, b = units.length;
  while (a < b) { const m = (a + b) >> 1; if (units[m].s <= t) a = m + 1; else b = m; }
  return a;
}

/** Đoạn nên đọc khi đang ở mốc t (ms): đoạn hiện tại nếu mới qua chưa tới một nửa, không thì đoạn kế */
export function locate(units, t) {
  let i = 0;
  while (i < units.length && units[i].s + units[i].d * 500 < t) i++;
  return i;
}

/** Đoạn đang phát ở mốc t (ms), đã dứt lời thì đoạn kế. Khác locate(): qua quá nửa vẫn tính, vì phụ đề của nó còn trên màn hình */
export function playing(units, t) {
  const i = begun(units, t) - 1;
  return i >= 0 && t < units[i].s + units[i].d * 1000 ? i : i + 1;
}

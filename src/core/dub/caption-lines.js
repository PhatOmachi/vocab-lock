/* Dòng phụ đề trên màn hình: dòng tiếng Anh đang nói và phần tiếng Việt đi kèm */

import { STOP, CLAUSE, begun } from './transcript.js';

const LINGER = 3000;   // phụ đề ở lại tối đa bao lâu sau từ cuối (ms)
const WORD_MAX = 1200; // người nói nghỉ lâu hơn chừng này thì thôi gạch chân từ vừa nói (ms)

/**
 * Chia một đoạn thành các dòng phụ đề ngắn: [{ s, e, words: [{ t, s, e }] }], mốc tính bằng ms.
 * Đoạn không có mốc từng từ (u.w) thì chia thời gian theo số ký tự.
 */
export function capLines(u, max = 84) {
  const list = u.en.split(' '), end = u.s + u.d * 1000;
  let at = u.w;
  if (!Array.isArray(at) || at.length < list.length) {
    const total = u.en.length + 1, span = Math.min(end - u.s, total * 90); // người nói chậm nhất cũng khoảng 11 ký tự/giây
    let n = 0;
    at = list.map((t) => { const s = u.s + (span * n) / total; n += t.length + 1; return s; });
  }
  const lines = [];
  let cur = null, len = 0;
  list.forEach((t, i) => {
    const s = at[i], next = i + 1 < list.length ? at[i + 1] : end;
    const full = cur && (len + t.length + 1 > max || (len > max * 0.6 && /[.?!,;:…]$/.test(cur.words[cur.words.length - 1].t)));
    if (!cur || full) { if (cur) cur.e = s; cur = { s, e: end, words: [] }; lines.push(cur); len = -1; }
    cur.words.push({ t, s, e: Math.min(next, s + WORD_MAX) });
    len += t.length + 1;
  });
  if (cur) cur.e = Math.min(end, cur.words[cur.words.length - 1].s + LINGER);
  return lines;
}

const lineCache = new WeakMap();
/** Dòng phụ đề và từ đang nói ở mốc t (ms): { unit, line, i } (i = -1: đang nghỉ giữa hai từ), null nếu không có lời */
export function captionAt(units, t) {
  const unit = units[begun(units, t) - 1];
  if (!unit) return null;
  if (!lineCache.has(unit)) lineCache.set(unit, capLines(unit));
  const line = lineCache.get(unit).find((l) => l.s <= t && t < l.e);
  return line ? { unit, line, i: line.words.findIndex((w) => w.s <= t && t < w.e) } : null;
}

// Từ hay mở đầu một vế: ngắt ngay trước chúng thì ít khi cắt đôi một cụm
const LEAD = new Set('và nhưng để vì nên mà thì là của trong với cho khi nếu hoặc hay rồi từ tới đến ở như những các một do bởi tại sau trước theo về bằng còn chứ cũng đã đang sẽ có không được bị vẫn cái mỗi mọi mình bạn họ tôi chúng'.split(' '));
const endsOf = (list) => { let n = -1; return list.map((t) => (n += t.length + 1)); };

/** Cắt bản dịch của cả đoạn theo từng dòng phụ đề tiếng Anh, để dòng Việt nằm dưới đúng ý của dòng Anh */
function splitVi(vi, lines) {
  const words = String(vi || '').split(/\s+/).filter(Boolean), n = lines.length;
  if (words.length < n * 2) return lines.map(() => words.join(' ')); // ngắn quá thì để cả câu ở mọi dòng
  const en = lines.flatMap((l) => l.words.map((w) => w.t)), enEnd = endsOf(en), viEnd = endsOf(words);
  // Hai bên cùng số câu thì khớp từng câu với nhau, không thì chia theo tỉ lệ cả đoạn
  const stops = (list, e) => e.filter((x, i) => STOP.test(list[i]) || i === list.length - 1);
  let a = stops(en, enEnd), b = stops(words, viEnd);
  if (a.length !== b.length) { a = a.slice(-1); b = b.slice(-1); }
  const place = (x) => {
    const k = a.findIndex((v) => x <= v), a0 = k ? a[k - 1] : 0, b0 = k ? b[k - 1] : 0;
    return b0 + ((x - a0) / (a[k] - a0)) * (b[k] - b0);
  };
  const out = [];
  let from = 0, count = 0;
  for (let k = 0; k < n - 1; k++) {
    count += lines[k].words.length;
    const last = en[count - 1], want = place(enEnd[count - 1]);
    const hard = STOP.test(last) ? 24 : CLAUSE.test(last) ? 14 : 10; // dòng Anh hết câu thì dòng Việt càng nên hết câu
    let best = from, least = Infinity;
    for (let i = from; i < words.length - (n - 1 - k); i++) {
      const rough = STOP.test(words[i]) ? 0 : CLAUSE.test(words[i]) ? (STOP.test(last) ? 14 : 2) : hard + (LEAD.has(words[i + 1].toLowerCase()) ? 0 : 7);
      const cost = Math.abs(viEnd[i] - want) + rough;
      if (cost < least) { least = cost; best = i; }
    }
    out.push(words.slice(from, best + 1).join(' '));
    from = best + 1;
  }
  out.push(words.slice(from).join(' '));
  return out;
}

const viCache = new WeakMap();
/** Dòng tiếng Việt đi với dòng phụ đề đang hiện. cap: kết quả của captionAt; vi: bản dịch cả đoạn */
export function viAt(cap, vi) {
  if (!cap || !vi) return '';
  const lines = lineCache.get(cap.unit);
  let c = viCache.get(cap.unit);
  if (!c || c.vi !== vi) viCache.set(cap.unit, c = { vi, list: splitVi(vi, lines) });
  return c.list[lines.indexOf(cap.line)] || '';
}

/** Từ để tra nghĩa: bỏ dấu câu dính ở hai đầu */
export const bareWord = (t) => String(t || '').replace(/^[^\p{L}\p{N}$€£]+|[^\p{L}\p{N}%+#]+$/gu, '');

/** Cụm từ, cả câu: như trên nhưng giữ dấu hỏi, dấu than vì có ích cho bản dịch */
export const barePhrase = (t) => String(t || '').replace(/^[^\p{L}\p{N}$€£]+|[^\p{L}\p{N}%+#?!]+$/gu, '');

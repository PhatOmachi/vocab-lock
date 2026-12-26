/* Đọc kết quả nghe kiểu OpenAI (verbose_json) thành từng từ kèm mốc thời gian.
   Mỗi máy chủ trả "words" một kiểu: cả từ, từ đã mất dấu câu, hay mảnh từ ("Colu", "mb", "ia"), nên luôn ghép lại theo câu trong "text". */

const bare = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const split = (t) => String(t || '').split(/\s+/).filter(Boolean);
const ms = (sec) => Math.round(Number(sec) * 1000);

/** Mỗi từ của câu lấy mốc của mảnh chứa chữ cái đầu tiên. Chữ hai bên không khớp nhau thì trả null */
function align(texts, parts) {
  const chars = parts.map((p) => bare(p.t));
  if (chars.join('') !== texts.map(bare).join('')) return null;
  let i = 0, used = 0; // đang ở mảnh nào, đã dùng mấy chữ của mảnh đó
  return texts.map((t) => {
    while (i < parts.length - 1 && used >= chars[i].length) { used -= chars[i].length; i++; }
    used += bare(t).length;
    return { t, s: parts[i].s };
  });
}

/** Chỉ biết mốc của cả câu: chia thời lượng câu theo số ký tự */
function spread(segments) {
  return segments.flatMap((g) => {
    const texts = split(g.text), from = ms(g.start), len = Math.max(0, ms(g.end) - from);
    const total = texts.reduce((n, t) => n + t.length + 1, 0);
    let at = 0;
    return texts.map((t) => { const s = Math.round(from + (len * at) / total); at += t.length + 1; return { t, s }; });
  });
}

/**
 * Trả { words: [{ t, s (ms) }], exact }. exact = false: mốc từng từ chỉ là ước lượng.
 * Có lời mà không có mốc nào cả thì trả null.
 */
export function readWords(j) {
  const segments = (Array.isArray(j.segments) ? j.segments : []).filter((g) => g && Number.isFinite(ms(g.start)) && Number.isFinite(ms(g.end)));
  const texts = split(typeof j.text === 'string' && j.text.trim() ? j.text : segments.map((g) => g.text).join(' '));
  if (!texts.length) return { words: [], exact: true };
  const raw = Array.isArray(j.words) && j.words.length ? j.words : segments.flatMap((g) => (Array.isArray(g.words) ? g.words : [])); // whisper.cpp để trong từng câu
  const parts = raw.map((w) => ({ t: String((w && (w.word ?? w.text)) || '').trim(), s: ms(w && w.start) })).filter((w) => w.t && Number.isFinite(w.s));

  let words = parts.length ? align(texts, parts) : null;
  // Chữ không khớp hẳn nhưng số lượng xấp xỉ thì đó vẫn là từng từ; nhiều hơn hẳn thì là mảnh từ, không dùng được
  if (!words && parts.length && parts.length <= texts.length * 1.15) words = parts.flatMap((p) => split(p.t).map((t) => ({ t, s: p.s })));
  const exact = !!words;
  if (!words) words = spread(segments);
  if (!words.length) return null;

  let last = 0;
  return {
    exact,
    words: words.filter((w) => /[\p{L}\p{N}]/u.test(w.t) && !/^\[.*\]$/.test(w.t)) // bỏ dấu đứng riêng, [Music], [BLANK_AUDIO]
      .map((w) => { last = Math.max(last, w.s); return { t: w.t.slice(0, 80), s: last }; })
  };
}

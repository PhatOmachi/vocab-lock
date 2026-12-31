/* Dịch chữ đang bôi đen: một từ thì như từ điển, một câu thì kèm từ đáng học */

import { translateTemplate } from '../settings/defaults.js';
import { cacheSet } from '../util/cache.js';
import { clean, cleanText, quote } from '../util/text.js';
import { isMultiline, layoutRule, readLayout } from './layout.js';
import { partialString } from './partial.js';
import { styleOf, templateRule } from './style.js';

const wordPrompt = ({ text, context, style, template }) =>
`You are an English–Vietnamese learner's dictionary.
The learner selected this word or phrase while reading: ${quote(text)}
Sentence/context where it appeared (may be empty): ${quote(context)}
${style ? `Translation style: ${style}\n` : ''}${templateRule(template)}
Return ONLY a JSON object:
{"vi": "...", "pos": "...", "ipa": "...", "reading": "...", "detail": "...", "example": "...", "example_vi": "..."}
Rules:
- vi: 1 to 3 short Vietnamese meanings separated by ", ". Put the meaning used in the context first. No explanations.
- pos: part of speech in English abbreviation: n, v, adj, adv, prep, conj, pron, phr, idiom.
- ipa: General American IPA between slashes.
- reading: approximate pronunciation written with Vietnamese syllables joined by "-", stressed syllable in UPPERCASE. Example: ubiquitous -> "diu-BÍCH-quơ-tợt".
- detail: the template above, filled in Vietnamese, one line per template line. Separate lines with "\\n".
- example: one short, natural English sentence using it (do not copy the given context).
- example_vi: Vietnamese translation of example.`;

const sentencePrompt = ({ text, context, style, template }) =>
`You are an English–Vietnamese translator and tutor.
Translate this English text the learner selected into Vietnamese.
Text: ${quote(text)}
Context where it appeared (may be empty): ${quote(context)}
${style ? `Translation style: ${style}\n` : ''}${templateRule(template)}
Return ONLY a JSON object:
{"translation": "...", "words": [{"en": "...", "vi": "..."}], "detail": "..."}
Rules:
- translation: natural Vietnamese translation of the whole text.${layoutRule(text)}
- words: up to 5 hard or useful words/phrases from the text worth learning. "en" is the English word as it appears, "vi" is a short Vietnamese meaning.
- detail: the template above, filled in Vietnamese for the key expression of the sentence; if the template does not fit, use "Ghi chú: ..." lines instead. One line per item, separate lines with "\\n".
- Write the keys in this exact order.`;

/** "detail" model có thể trả chuỗi, mảng dòng hoặc object {Nhãn: giá trị} -> chuỗi nhiều dòng */
function detailText(d) {
  if (Array.isArray(d)) d = d.map((x) => (x && typeof x === 'object' ? Object.values(x).join(': ') : x)).join('\n');
  else if (d && typeof d === 'object') d = Object.entries(d).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('\n');
  return cleanText(String(d || '').replace(/\\n/g, '\n'), 1500);
}

/** Từ/cụm từ ngắn (<= 5 chữ, một dòng, không có dấu kết câu) -> chế độ "word", còn lại là "sentence" */
function isWordMode(text) {
  const t = String(text || '').trim();
  return !!t && !isMultiline(t) && !/[.!?…]/.test(t) && t.split(/\s+/).filter(Boolean).length <= 5;
}

export function createSelectionTranslator({ ask, settings }) {
  const cache = new Map();

  /**
   * over: { style, instructions, template, deep } ghi đè cấu hình đã lưu
   * stream: { signal, onPartial({ field, text }) } để hiện dần bản dịch
   */
  return async function translate(text, context, over, stream) {
    if (!text) return { ok: false, error: 'Không có chữ để dịch.' };
    const o = over || {};
    const s = await settings.get();
    const style = styleOf(s, o);
    const template = translateTemplate({ translateTemplate: o.template !== undefined ? o.template : s.translateTemplate });
    const mode = isWordMode(text) ? 'word' : 'sentence';
    // Dịch kỹ: có suy nghĩ nên cần chờ lâu hơn và chừa token cho phần suy nghĩ
    const deep = !!o.deep;
    const ck = [deep ? 'deep' : '', mode, text, context, style.key, style.instructions, template].join('|');
    const hit = cache.get(ck);
    if (hit) return hit;

    const opts = {
      ...(deep ? { timeout: 120000, maxTokens: 8000, think: true } : { timeout: 25000, maxTokens: 1200 }),
      signal: stream && stream.signal,
      onText: stream && stream.onPartial ? partialField(mode === 'word' ? 'vi' : 'translation', stream.onPartial) : null
    };
    const words = { text, context, style: style.prompt, template };
    let out;
    if (mode === 'word') {
      const r = await ask(wordPrompt(words), { ...opts, feature: 'translate-word' });
      out = {
        ok: true, mode: 'word', text,
        vi: clean(r.vi), pos: clean(r.pos, 20), ipaAI: clean(r.ipa, 80), reading: clean(r.reading, 80),
        detail: detailText(r.detail),
        example: clean(r.example, 300), exampleVi: clean(r.example_vi, 300)
      };
    } else {
      const r = await ask(sentencePrompt(words), { ...opts, feature: 'translate-sentence' });
      const picked = (Array.isArray(r.words) ? r.words : []).slice(0, 5)
        .map((w) => ({ en: clean(w && w.en, 120), vi: clean(w && w.vi, 120) }))
        .filter((w) => w.en && w.vi);
      out = { ok: true, mode: 'sentence', text, translation: readLayout(r.translation, text, 4000), detail: detailText(r.detail), words: picked };
    }
    cacheSet(cache, ck, out, 100);
    return out;
  };
}

/** Đọc dần một trường của JSON đang viết dở, báo tối đa mỗi 80 ms một lần */
function partialField(field, onPartial) {
  let last = '', at = 0;
  return (acc) => {
    const text = partialString(acc, field), now = Date.now();
    if (!text || text === last || now - at < 80) return;
    at = now;
    last = text;
    try { onPartial({ field, text }); } catch (e) { /* lỗi vẽ không chặn việc dịch */ }
  };
}

/* Dịch nhanh (Alt+W): chỉ lấy nghĩa */

import { llmReady } from '../ai/config.js';
import { fail } from '../net/http.js';
import { cacheSet } from '../util/cache.js';
import { clean, cleanLayout, quote } from '../util/text.js';
import { isMultiline, layoutRule, readLayout } from './layout.js';

const QUICK_PATIENCE = 1200; // AI chưa xong sau chừng này (ms) thì hiện tạm bản dịch máy
const NO_TEXT = { ok: false, error: 'Không có chữ để dịch.' };

const wordPrompt = (text, ctx) =>
`Translate into Vietnamese: ${quote(text)}
${ctx ? `It appears in: ${quote(ctx)}\n` : ''}Return ONLY JSON: {"vi": "...", "reading": "..."}
- vi: 1 to 3 short common Vietnamese meanings separated by ", ".${ctx ? ' Put the meaning used in that sentence first.' : ''}
- reading: approximate English pronunciation written with Vietnamese syllables joined by "-", stressed syllable in UPPERCASE. Example: ubiquitous -> "diu-BÍCH-quơ-tợt".
No explanations, no notes.`;

const sentencePrompt = (text, ctx) =>
`Translate into Vietnamese: ${quote(text)}
${ctx ? `Surrounding text, for context only: ${quote(ctx)}\n` : ''}Return ONLY JSON: {"vi": "..."}
One natural Vietnamese translation. Translate the meaning of idioms, slang and phrasal verbs, not word by word. No explanations, no notes.${layoutRule(text)}`;

/** machines: các nguồn dịch máy theo thứ tự ưu tiên, mỗi nguồn { id, name, ready(), translate(text) } */
export function createQuickTranslator({ ask, settings, secrets, machines }) {
  const cache = new Map();
  const answer = (source, text, vi, reading = '') => ({ ok: true, mode: 'quick', source, text, vi, reading });

  async function byAi(text, context = '', { timeout = 15000, signal } = {}) {
    if (!text) return NO_TEXT;
    const ctx = context && context !== text ? context : '';
    const ck = `ai|${text}|${ctx}`;
    if (cache.has(ck)) return cache.get(ck);
    const short = !isMultiline(text) && text.split(/\s+/).length <= 4;
    const r = await ask((short ? wordPrompt : sentencePrompt)(text, ctx), { timeout, feature: 'quick', signal, ...(signal ? { onText: () => {} } : {}) }); // stream thì đóng hộp dịch là ngắt được
    const vi = readLayout(r.vi, text, 4000);
    if (!vi) return { ok: false, error: 'AI không trả về nghĩa.' };
    const out = answer('ai', text, vi, short ? clean(r.reading, 80) : '');
    cacheSet(cache, ck, out, 200);
    return out;
  }

  /** Thử lần lượt từng nguồn dịch máy; hỏng hết thì null */
  async function byMachine(text) {
    for (const m of machines) {
      if (!(await m.ready())) continue;
      const ck = `${m.id}|${text}`;
      if (cache.has(ck)) return cache.get(ck);
      try {
        const out = answer(m.id, text, await m.translate(text));
        cacheSet(cache, ck, out, 200);
        return out;
      } catch (e) {
        console.warn(`[VL] ${m.name} lỗi:`, e && e.message);
      }
    }
    return null;
  }

  /**
   * Mặc định: dịch máy, hỏng thì AI. Người dùng chọn AI (quickSource 'ai'): AI trước.
   * Có model không tắt được suy nghĩ nên trả lời lâu: đưa bản dịch máy cho đọc tạm qua onInterim rồi vẫn chờ AI.
   * AI lỗi thì trả bản dịch máy kèm aiError để hộp dịch nói rõ lý do.
   */
  async function translate(rawText, rawContext, { signal, onInterim } = {}) {
    const text = cleanLayout(rawText, 1000), context = clean(rawContext, 400);
    if (!text) return NO_TEXT;
    const askAi = (timeout) => byAi(text, context, { timeout, signal }).catch(fail);
    const { quickSource } = await settings.get();
    if (quickSource !== 'ai' || !llmReady((await secrets.get()).llm)) return (await byMachine(text)) || askAi(15000);

    const ai = askAi(onInterim ? 30000 : 8000);
    let r = await Promise.race([ai, new Promise((resolve) => setTimeout(resolve, QUICK_PATIENCE))]);
    if (r && r.ok) return r;
    const mt = await byMachine(text);
    if (!r) {
      if (mt && onInterim) onInterim(mt);
      r = await ai;
      if (r.ok) return r;
    }
    return mt ? { ...mt, aiError: r.error } : r;
  }

  return {
    translate, byAi,
    /** Quên bản dịch cũ của một nguồn (khi đổi key) */
    forget: (source) => { for (const k of [...cache.keys()]) if (k.startsWith(source + '|')) cache.delete(k); }
  };
}

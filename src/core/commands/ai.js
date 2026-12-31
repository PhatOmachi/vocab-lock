import { fail } from '../net/http.js';
import { clean, cleanLayout } from '../util/text.js';

/* Lệnh dùng và cấu hình AI. ctx.signal / ctx.onPart chỉ có khi gọi qua kênh trả lời dần. */
const NOT_FOUND = { ok: false, error: 'Không tìm thấy từ.' };

export const aiCommands = ({ ai, learner, translateSelection, page, quick, words }) => ({
  aiFill: async (m) => ({ ok: true, ...(await learner.fill(clean(m.en, 120), clean(m.context, 400))) }),

  async aiGrade(m) {
    const w = await words.get(m.wordId);
    return w ? { ok: true, ...(await learner.grade(w, clean(m.answer, 200))) } : NOT_FOUND;
  },

  async aiExplain(m) {
    const en = clean(m.en, 1000);
    if (!en) return { ok: false, error: 'Không có chữ để giải thích.' };
    return { ok: true, ...(await learner.explain(en, clean(m.vi, 300), clean(m.context, 400))) };
  },

  aiTranslate: (m, { signal, onPart } = {}) => translateSelection(cleanLayout(m.text, 1000), clean(m.context, 400),
    { style: m.style, instructions: m.instructions, template: m.template, deep: m.deep }, { signal, onPartial: onPart }),

  aiQuickMeaning: (m, { signal, onPart } = {}) => quick.translate(m.text, m.context,
    { signal, onInterim: onPart && ((r) => onPart({ r })) }),

  /** Dịch 1 lô câu của trang; luôn trả lại gen để trang bỏ kết quả của phiên cũ */
  async aiTranslateBatch(m, { signal, onPart } = {}) {
    try {
      return { ...(await page.batch(m.items, clean(m.title, 200), { signal, onRow: onPart && ((t) => onPart({ t })) })), gen: m.gen };
    } catch (e) {
      return { ...fail(e), gen: m.gen };
    }
  },

  /** Soi câu: cặp từ, cấu trúc, ngữ pháp */
  async aiAnalyzeSentence(m) {
    const en = clean(m.en, 800);
    return en ? page.analyze(en, clean(m.vi, 1500)) : { ok: false, error: 'Không có câu để soi.' };
  },

  /** Số liệu thời gian 50 lần gọi AI gần nhất (xem từ console) */
  aiStats: async () => ({ ok: true, entries: ai.stats() })
});

export const setupCommands = ({ setup, secrets }) => ({
  getCaps: () => secrets.refreshCaps(),
  setMic: (m) => secrets.refreshCaps({ mic: !!m.granted }),
  getAiConfig: () => setup.summary(),
  listLlmModels: (m) => setup.listLlmModels(m),
  saveLlm: (m) => setup.saveLlm(m),
  async clearLlm(m) { await setup.clearLlm(m.slot); return { ok: true }; },
  listTtsModels: (m) => setup.listTtsModels(m),
  saveTts: (m) => setup.saveTts(m),
  async clearTts() { await setup.clearTts(); return { ok: true }; },
  saveStt: (m) => setup.saveStt(m),
  async clearStt() { await setup.clearStt(); return { ok: true }; },
  saveDeepgram: (m) => setup.saveDeepgram(m),
  saveMsTranslator: (m) => setup.saveMicrosoft(m)
});

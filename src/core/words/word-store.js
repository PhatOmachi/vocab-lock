import { createQueue } from '../util/queue.js';
import { clean, cleanText, wordKey } from '../util/text.js';
import { EXTRA_FIELDS, newWord } from './word.js';

/** Kho từ. Mọi thay đổi đi qua đây và chạy lần lượt, nên trang quản lý và lúc chấm bài không đè mất dữ liệu của nhau. */
export function createWordStore(storage, { onAdded = () => {} } = {}) {
  const serial = createQueue();
  const list = async () => {
    const { words } = await storage.get('words');
    return Array.isArray(words) ? words : [];
  };
  /** fn(words) sửa mảng rồi trả kết quả; trả false thì không ghi */
  const mutate = (fn) => serial(async () => {
    const words = await list();
    const r = fn(words);
    if (r !== false) await storage.set({ words });
    return r;
  });

  async function update(id, fn) {
    const w = await mutate((words) => {
      const i = words.findIndex((x) => x.id === id);
      if (i < 0) return false;
      const next = { ...words[i] };
      fn(next);
      next.updatedAt = Date.now();
      words[i] = next;
      return next;
    });
    return w || null;
  }

  /** Thêm hoặc cập nhật (trùng từ tiếng Anh thì cập nhật và học lại) */
  async function addMany(items) {
    let added = 0, updated = 0, invalid = 0;
    await mutate((words) => {
      const idx = new Map(words.map((w, i) => [wordKey(w.en), i]));
      for (const it of items) {
        const en = clean(it.en, 120), vi = clean(it.vi), note = cleanText(it.note);
        if (!en || !vi) { invalid++; continue; }
        const k = wordKey(en);
        if (idx.has(k)) {
          const i = idx.get(k);
          const w = { ...words[i], en, vi, note: it.note !== undefined ? note : (words[i].note || ''), learned: false, updatedAt: Date.now() };
          for (const f of EXTRA_FIELDS) if (it[f]) w[f] = clean(it[f], f === 'context' ? 400 : 300);
          words[i] = w;
          updated++;
        } else {
          idx.set(k, words.length);
          words.push(newWord({ ...it, en, vi, note }));
          added++;
        }
      }
      return added + updated > 0;
    });
    if (added) onAdded();
    return { ok: true, added, updated, invalid };
  }

  return {
    list, mutate, update, addMany,
    /** Tạo kho rỗng nếu chưa có */
    init: () => mutate((words) => !words.length),
    get: async (id) => (await list()).find((w) => w.id === id) || null,
    find: async (en) => (await list()).find((w) => wordKey(w.en) === wordKey(en)) || null
  };
}

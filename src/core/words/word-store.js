import { createQueue } from '../util/queue.js';
import { clean, cleanText, uid, wordKey } from '../util/text.js';
import { EXTRA_FIELDS, fillBlanks, newWord } from './word.js';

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

  /** Sửa tay mọi trường của một từ. Trả 'ok' | 'dup' (từ khác đã dùng chữ này) | 'gone' (từ không còn) */
  async function edit(id, f) {
    const en = clean(f.en, 120);
    let result = 'gone';
    await mutate((words) => {
      if (words.some((x) => x.id !== id && wordKey(x.en) === wordKey(en))) { result = 'dup'; return false; }
      const i = words.findIndex((x) => x.id === id);
      if (i < 0) return false;
      words[i] = {
        ...words[i], en, vi: clean(f.vi), note: cleanText(f.note), pos: clean(f.pos, 20), ipaCustom: clean(f.ipaCustom, 80), reading: clean(f.reading, 80),
        example: clean(f.example), exampleVi: clean(f.exampleVi), updatedAt: Date.now()
      };
      result = 'ok';
      return true;
    });
    return result;
  }

  /** Gộp danh sách khác vào kho: từ mới thì thêm, trùng thì giữ bản sửa sau cùng */
  async function merge(incoming) {
    let added = 0, updated = 0, kept = 0;
    await mutate((words) => {
      const at = new Map(words.map((w, i) => [wordKey(w.en), i])), ids = new Set(words.map((w) => w.id));
      for (const w of incoming) {
        const k = wordKey(w.en), i = at.get(k);
        if (i === undefined) {
          const id = ids.has(w.id) ? uid() : w.id;
          ids.add(id);
          at.set(k, words.length);
          words.push({ ...w, id });
          added++;
        } else if ((w.updatedAt || 0) > (words[i].updatedAt || 0)) {
          words[i] = { ...w, id: words[i].id };
          updated++;
        } else kept++;
      }
      return added + updated > 0;
    });
    return { added, updated, kept };
  }

  return {
    list, mutate, update, addMany, edit, merge,
    /** Đổi qua lại giữa đang học và đã thuộc */
    toggleLearned: (id) => update(id, (w) => {
      w.learned = !w.learned;
      if (!w.learned) w.streak = 0;
    }),
    remove: (id) => mutate((words) => {
      const i = words.findIndex((x) => x.id === id);
      return i >= 0 && !!words.splice(i, 1);
    }),
    /** Thay cả kho; trùng từ tiếng Anh thì lấy bản đứng sau. Trả số từ */
    replaceAll: (next) => mutate((words) => {
      words.splice(0, words.length, ...new Map(next.map((w) => [wordKey(w.en), w])).values());
      return words.length;
    }),
    /** Điền ô còn trống của các từ. items: [{ id, … }] */
    fillBlanks: (items) => mutate((words) => {
      const byId = new Map(items.map((it) => [it.id, it]));
      words.forEach((w, i) => {
        if (byId.has(w.id)) words[i] = { ...fillBlanks({ ...w }, byId.get(w.id)), updatedAt: Date.now() };
      });
      return byId.size;
    }),
    /** Tạo kho rỗng nếu chưa có */
    init: () => mutate((words) => !words.length),
    get: async (id) => (await list()).find((w) => w.id === id) || null,
    find: async (en) => (await list()).find((w) => wordKey(w.en) === wordKey(en)) || null
  };
}

/* Bản dịch và lời đã nghe của từng video, để xem lại không phải gọi AI / nghe lần nữa */

import { createQueue } from '../util/queue.js';

const LISTS = { long: 'dubIndex', short: 'dubShorts' }; // hai danh sách mã video, mới nhất đứng đầu
const KEEP = { long: 10, short: 3 };                   // Shorts giữ ít cho đỡ tốn chỗ, và không đẩy bản dịch của video dài ra

export const isVideoId = (id) => /^[\w-]{6,20}$/.test(id);

export function createDubStore(storage) {
  const mem = new Map(); // videoId -> { sig, at, t: { hash(en): vi } }
  const serial = createQueue();

  /** Bản dịch đã có của video; đổi AI hoặc lời dặn (sig) thì bỏ bản cũ */
  async function open(videoId, sig) {
    let e = mem.get(videoId);
    if (!e) {
      const k = `dub:${videoId}`;
      e = (await storage.get(k))[k];
      // Hai lô chạy song song: lô kia có thể đã nạp xong trong lúc chờ
      if (mem.has(videoId)) e = mem.get(videoId);
    }
    if (!e || e.sig !== sig || !e.t) e = { sig, at: Date.now(), t: {} };
    mem.delete(videoId);
    mem.set(videoId, e);
    while (mem.size > 3) mem.delete(mem.keys().next().value);
    return e;
  }

  /**
   * Ghi dữ liệu của một video rồi bỏ các video cũ nhất cùng loại (Shorts hay không). Lỗi ghi (đầy bộ nhớ) thì xoá bớt rồi thử lại 1 lần:
   * video dài cần chỗ thì bỏ hết Shorts, còn Shorts thì không đụng tới video dài.
   */
  const write = (videoId, short, key, value) => serial(async () => {
    const got = await storage.get(Object.values(LISTS));
    const old = (kind) => (Array.isArray(got[LISTS[kind]]) ? got[LISTS[kind]] : []).filter((x) => x !== videoId);
    const lists = { long: old('long'), short: old('short') };
    lists[short ? 'short' : 'long'].unshift(videoId);
    const put = async (keep) => {
      const drop = Object.keys(LISTS).flatMap((kind) => lists[kind].splice(keep[kind]));
      if (drop.length) await storage.remove(drop.flatMap((x) => [`dub:${x}`, `dubw:${x}`]));
      await storage.set({ [key]: value(), [LISTS.long]: lists.long, [LISTS.short]: lists.short });
    };
    try { await put(KEEP); } catch (err) { await put(short ? { ...KEEP, short: 1 } : { long: 2, short: 0 }); }
  }).catch((err) => console.warn('[VL] Không lưu được dữ liệu thuyết minh:', err && err.message));

  return {
    open,
    save: (videoId, e, short = false) => write(videoId, short, `dub:${videoId}`, () => { e.at = Date.now(); return e; }),

    /** Lời đã nghe: [[từ ms, tới ms, [[s, d, en]...]]...]. by: ai nghe (listener.id()); lời của bên khác nghe thì coi như chưa có */
    async heard(videoId, by) {
      const k = `dubw:${videoId}`;
      let r = isVideoId(videoId) ? (await storage.get(k))[k] : null;
      if (Array.isArray(r)) r = { by: 'deepgram', regions: r }; // bản lưu tới v2.21
      return r && r.by === by && Array.isArray(r.regions) ? r.regions : [];
    },
    async saveHeard(videoId, regions, by = 'deepgram', short = false) {
      if (!isVideoId(videoId) || !Array.isArray(regions) || !regions.length) return false;
      await write(videoId, short, `dubw:${videoId}`, () => ({ by: String(by), regions: regions.slice(0, 200) }));
      return true;
    }
  };
}

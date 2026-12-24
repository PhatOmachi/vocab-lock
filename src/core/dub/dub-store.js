/* Bản dịch và lời đã nghe của từng video, để xem lại không phải gọi AI / Deepgram lần nữa */

import { createQueue } from '../util/queue.js';

const DUB_KEEP = 10; // số video được giữ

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

  /** Ghi dữ liệu của một video, chỉ giữ DUB_KEEP video gần nhất. Lỗi ghi (đầy bộ nhớ) thì xoá bản cũ rồi thử lại 1 lần. */
  const write = (videoId, key, value) => serial(async () => {
    const { dubIndex = [] } = await storage.get('dubIndex');
    let index = [videoId, ...(Array.isArray(dubIndex) ? dubIndex : []).filter((x) => x !== videoId)];
    const put = async (keep) => {
      const drop = index.slice(keep);
      index = index.slice(0, keep);
      if (drop.length) await storage.remove(drop.flatMap((x) => [`dub:${x}`, `dubw:${x}`]));
      await storage.set({ [key]: value(), dubIndex: index });
    };
    try { await put(DUB_KEEP); } catch (err) { await put(2); }
  }).catch((err) => console.warn('[VL] Không lưu được dữ liệu thuyết minh:', err && err.message));

  return {
    open,
    save: (videoId, e) => write(videoId, `dub:${videoId}`, () => { e.at = Date.now(); return e; }),

    /** Lời đã nghe: [[từ ms, tới ms, [[s, d, en]...]]...] */
    async heard(videoId) {
      const k = `dubw:${videoId}`;
      const r = isVideoId(videoId) ? (await storage.get(k))[k] : null;
      return Array.isArray(r) ? r : [];
    },
    async saveHeard(videoId, regions) {
      if (!isVideoId(videoId) || !Array.isArray(regions) || !regions.length) return false;
      await write(videoId, `dubw:${videoId}`, () => regions.slice(0, 200));
      return true;
    }
  };
}

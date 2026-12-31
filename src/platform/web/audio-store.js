import { b64ToBytes, bufToB64 } from '../../core/util/bytes.js';

/** Giữ câu đã đọc trong Cache API của trình duyệt. Cổng `audioStore`: { b64, type } theo khoá */
export function webAudioStore({ name, keep }) {
  const url = (key) => `https://vocab-lock.invalid/tts/${key}`;
  return {
    async get(key) {
      const hit = await (await caches.open(name)).match(url(key));
      return hit ? { b64: bufToB64(await hit.arrayBuffer()), type: hit.headers.get('content-type') || 'audio/mpeg' } : null;
    },
    /** Lưu thêm một câu, bỏ bớt câu cũ nhất khi quá `keep` câu */
    async put(key, { b64, type }) {
      const box = await caches.open(name);
      await box.put(url(key), new Response(b64ToBytes(b64), { headers: { 'content-type': type } }));
      const all = await box.keys();
      for (const old of all.slice(0, Math.max(0, all.length - keep))) await box.delete(old);
    },
    clear: async () => { await caches.delete(name); }
  };
}

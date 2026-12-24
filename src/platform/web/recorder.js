import { transcribe } from '../../core/speech/transcribe.js';

const MIN_BYTES = 800; // ngắn hơn thì coi như chưa nói gì
const TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
const mimeType = () => (window.MediaRecorder && TYPES.find((t) => MediaRecorder.isTypeSupported(t))) || '';

/** Cổng `recorder` của lõi: thu âm bằng micro của trình duyệt rồi gửi đi nhận dạng */
export function createWebRecorder() {
  let rec = null, stream = null, chunks = [], stopped = null, limit = 0;

  function release() {
    clearTimeout(limit);
    if (stream) for (const t of stream.getTracks()) t.stop();
    stream = rec = null;
  }

  return {
    async start({ maxMs }) {
      if (rec) release();
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      } catch (e) {
        return { ok: false, error: /NotAllowed|Permission|Security/i.test(e.name + e.message) ? 'mic-denied' : 'mic-error', detail: String(e) };
      }
      chunks = [];
      const type = mimeType();
      rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      stopped = new Promise((r) => { rec.onstop = r; });
      rec.start();
      limit = setTimeout(() => { if (rec && rec.state === 'recording') rec.stop(); }, maxMs || 8000); // nơi gọi quên dừng
      return { ok: true };
    },
    async stop(recognizer) {
      if (!rec) return { ok: false, error: 'not-recording' };
      if (rec.state === 'recording') rec.stop();
      await stopped;
      const audio = new Blob(chunks, { type: (rec && rec.mimeType) || 'audio/webm' });
      release();
      if (audio.size < MIN_BYTES) return { ok: false, error: 'empty' };
      return transcribe({ ...recognizer, fetch: (...a) => fetch(...a), audio, type: audio.type.split(';')[0] });
    },
    async cancel() {
      try { if (rec && rec.state === 'recording') rec.stop(); } catch (e) { /* đã dừng */ }
      release();
    }
  };
}

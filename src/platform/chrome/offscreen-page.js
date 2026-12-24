import { OFFSCREEN } from './offscreen-host.js';

/** Phía trang ẩn: làm việc service worker nhờ (xem offscreen-host.js) bằng cổng player và recorder của trình duyệt */
export function serveOffscreen({ player, recorder }) {
  const jobs = {
    play: async (m) => ({ ok: await player.play(m.url, m.rate) }),
    recStart: (m) => recorder.start(m),
    recStop: (m) => recorder.stop(m),
    recCancel: async () => { await recorder.cancel(); return { ok: true }; }
  };
  chrome.runtime.onMessage.addListener((m, sender, reply) => {
    if (!m || m.target !== OFFSCREEN || !Object.hasOwn(jobs, m.type)) return false;
    jobs[m.type](m).then(reply, (e) => reply({ ok: false, error: 'unknown', detail: String(e) }));
    return true;
  });
}

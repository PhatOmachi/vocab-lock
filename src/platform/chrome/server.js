import { fail } from '../../core/net/http.js';
import { OFFSCREEN } from './offscreen-host.js';
import { STREAM_PORT } from './protocol.js';

const PING_MS = 15000; // model suy nghĩ lâu không gửi chữ nào: ping giữ service worker khỏi bị tắt sau 30 giây

/** Nhận lệnh từ các trang và trả kết quả của `commands` (tên lệnh -> hàm) */
export function serve(commands) {
  const run = async (m, ctx) => {
    try {
      return await commands[m.type](m, ctx);
    } catch (e) {
      return fail(e);
    }
  };
  const known = (m) => !!m && Object.hasOwn(commands, m.type);

  chrome.runtime.onMessage.addListener((m, sender, reply) => {
    if (!known(m) || m.target === OFFSCREEN) return false;
    run(m, { sender }).then(reply);
    return true;
  });

  // Kênh trả lời dần: trang đóng kênh thì huỷ việc đang làm
  if (chrome.runtime.onConnect) chrome.runtime.onConnect.addListener((port) => {
    if (!port || port.name !== STREAM_PORT) return;
    let closed = false, started = false;
    const ctl = new AbortController();
    const send = (msg) => {
      if (closed) return false;
      try { port.postMessage(msg); return true; } catch (e) { closed = true; return false; }
    };
    const ping = setInterval(() => send({ kind: 'ping' }), PING_MS);
    port.onDisconnect.addListener(() => { closed = true; clearInterval(ping); ctl.abort(); });
    port.onMessage.addListener(async (m) => {
      if (started || closed) return;
      started = true;
      const result = known(m)
        ? await run(m, { sender: port.sender, signal: ctl.signal, onPart: (part) => send({ kind: 'part', ...part }) })
        : { ok: false, error: 'Unsupported', code: 'unsupported' };
      clearInterval(ping);
      if (send({ kind: 'done', result })) {
        try { port.disconnect(); } catch (e) { /* trang đã đóng */ }
      }
    });
  });
}

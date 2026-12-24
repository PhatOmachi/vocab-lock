/* Cổng `client` cho giao diện của extension: nói chuyện với service worker */

import { readState } from '../../core/state.js';
import { STREAM_PORT } from './protocol.js';
import { chromeStorage } from './storage.js';

/** @returns {import('../../core/client.js').Client} */
export function createChromeClient() {
  const storage = chromeStorage('local');
  const lostListeners = new Set();
  /** Extension vừa cập nhật / tải lại: trang cũ không gọi được service worker nữa */
  const lost = () => { for (const fn of [...lostListeners]) fn(); };

  async function send(msg) {
    try {
      return await chrome.runtime.sendMessage(msg);
    } catch (e) {
      if (/context invalidated/i.test(String(e))) lost();
      return null;
    }
  }

  /** resend: kênh đứt giữa chừng thì gửi lại một lần bằng tin nhắn thường */
  function stream(msg, onPart, { resend = true } = {}) {
    let port = null, settled = false, resolve;
    const p = new Promise((r) => { resolve = r; });
    const settle = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
      try { if (port) port.disconnect(); } catch (e) { /* kênh đã đóng */ }
    };
    const dropped = () => {
      if (settled) return;
      settled = true;
      if (resend) send(msg).then(resolve);
      else resolve(null);
    };
    try {
      port = chrome.runtime.connect({ name: STREAM_PORT });
      port.onMessage.addListener((m) => {
        if (settled || !m) return;
        if (m.kind === 'part') {
          try { onPart(m); } catch (e) { /* lỗi vẽ không chặn phần sau */ }
        } else if (m.kind === 'done') settle(m.result);
      });
      port.onDisconnect.addListener(dropped);
      port.postMessage(msg);
    } catch (e) {
      dropped();
    }
    p.cancel = () => settle(null);
    return p;
  }

  return {
    id: chrome.runtime.id,
    storage, send, stream,
    getState: async () => {
      try {
        return await readState(storage);
      } catch (e) {
        lost();
        throw e;
      }
    },
    onMessage(fn) {
      const listen = (msg, sender, reply) => { if (msg && fn(msg)) reply({ ok: true }); };
      chrome.runtime.onMessage.addListener(listen);
      return () => { try { chrome.runtime.onMessage.removeListener(listen); } catch (e) { /* extension vừa cập nhật */ } };
    },
    isAlive() { try { return !!chrome.runtime.id; } catch (e) { return false; } },
    onLost(fn) { lostListeners.add(fn); return () => lostListeners.delete(fn); }
  };
}

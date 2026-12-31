/* Cổng `client`: đường duy nhất để giao diện nhờ lõi làm việc.
   Extension đi qua service worker (platform/chrome/client.js); web / app chạy chung một trang thì dùng createLocalClient. */

import { fail } from './net/http.js';
import { readState } from './state.js';

/**
 * @typedef {object} Client
 * @property {string} id
 * @property {(msg: {type: string}) => Promise<object|null>} send   null = không liên lạc được
 * @property {(msg: {type: string}, onPart: (part: object) => void, opts?: {resend?: boolean}) => Promise<object|null> & {cancel(): void}} stream
 *   Trả lời dần: onPart nhận từng phần, Promise nhận kết quả cuối; cancel() thì Promise ra null
 * @property {() => Promise<object>} getState
 * @property {object} storage            cổng storage của lõi
 * @property {(fn: (msg: object) => boolean|void) => () => void} onMessage   lệnh gửi tới giao diện; fn trả true nếu đã nhận
 * @property {() => boolean} isAlive      còn liên lạc được với lõi không
 * @property {(fn: () => void) => () => void} onLost   mất liên lạc hẳn (extension vừa cập nhật)
 */

/** @returns {Client} */
export function createLocalClient(app, storage) {
  const run = async (m, ctx) => {
    if (!Object.hasOwn(app.commands, m.type)) return { ok: false, code: 'unsupported', error: 'Unsupported' };
    try { return await app.commands[m.type](m, ctx); } catch (e) { return fail(e); }
  };
  const listeners = new Set();
  return {
    id: 'local',
    storage,
    send: (m) => run(m, {}),
    stream(m, onPart) {
      const ctl = new AbortController();
      const p = run(m, { signal: ctl.signal, onPart }).then((r) => (ctl.signal.aborted ? null : r));
      p.cancel = () => ctl.abort();
      return p;
    },
    getState: () => readState(storage),
    onMessage(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    isAlive: () => true,
    onLost: () => () => {},
    /** Gửi lệnh tới giao diện (vd nút "Dịch" của app) */
    post: (m) => { for (const fn of listeners) fn(m); }
  };
}

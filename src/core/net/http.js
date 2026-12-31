/** Lỗi có mã để giao diện biết phải làm gì (auth, no-key, quota, network, parse, aborted…) */
export class AppError extends Error {
  constructor(code, msg) { super(msg || code); this.code = code; }
}

export const fail = (e) => ({ ok: false, error: (e && e.message) || String(e), code: (e && e.code) || 'error' });

/** Gọi mạng có giới hạn thời gian; `fetch` do nền tảng cung cấp */
export function createHttp(fetch) {
  return async function request(url, opts = {}, ms = 15000) {
    const ext = opts.signal;
    const ctl = new AbortController();
    let timedOut = false;
    const onExt = () => ctl.abort();
    if (ext) {
      if (ext.aborted) throw new AppError('aborted', 'Đã huỷ.');
      ext.addEventListener('abort', onExt, { once: true });
    }
    const t = setTimeout(() => { timedOut = true; ctl.abort(); }, ms);
    try {
      return await fetch(url, { ...opts, signal: ctl.signal });
    } catch (e) {
      if (ext && ext.aborted) throw new AppError('aborted', 'Đã huỷ.');
      if (timedOut) throw new AppError('network', 'Phản hồi quá lâu.');
      throw e;
    } finally {
      clearTimeout(t);
      if (ext) ext.removeEventListener('abort', onExt);
    }
  };
}

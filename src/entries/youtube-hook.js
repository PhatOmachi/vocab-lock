/* Script chạy trong chính trang YouTube (world MAIN), phải có mặt trước khi trình phát khởi động */

import { installHook } from '../features/youtube/hook.js';

if (!window.__vlDubHook) {
  Object.defineProperty(window, '__vlDubHook', { value: true });
  installHook();
}

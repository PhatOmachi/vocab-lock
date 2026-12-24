/* Bản sao cài đặt và các tính năng đang dùng được, cho giao diện đọc ngay không phải chờ */

import { normSettings } from '../core/settings/defaults.js';

export function createSession(client) {
  const session = {
    settings: normSettings(),
    caps: { llm: false, llmName: 'AI', deepgram: false, mic: false },
    /** Tên AI đang dùng, để ghi trong thông báo */
    get aiName() { return session.caps.llmName || 'AI'; },
    /** Đọc lại từ kho. Trả toàn bộ trạng thái (words, pendingQuiz…) */
    async refresh() {
      const d = await client.getState();
      session.settings = d.settings;
      session.caps = d.caps;
      return d;
    },
    /** Có AI chưa; chưa có thì đọc lại kho một lần vì có thể vừa cấu hình xong */
    async hasAi() {
      if (!session.caps.llm) await session.refresh().catch(() => {});
      return session.caps.llm;
    }
  };
  return session;
}

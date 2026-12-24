import { createQueue } from '../util/queue.js';
import { normSettings } from './defaults.js';

/** Nơi duy nhất đọc và ghi cài đặt. Ghi lần lượt để hai nơi đổi cùng lúc không đè mất nhau. */
export function createSettingsStore(storage) {
  const serial = createQueue();
  const get = async () => normSettings((await storage.get('settings')).settings);
  return {
    get,
    /** Đổi vài mục, giữ nguyên các mục khác. Trả cài đặt mới */
    patch: (patch) => serial(async () => {
      const next = normSettings({ ...(await get()), ...patch });
      await storage.set({ settings: next });
      return next;
    }),
    /** Thay toàn bộ (nhập file sao lưu) */
    replace: (settings) => serial(async () => {
      const next = normSettings(settings);
      await storage.set({ settings: next });
      return next;
    })
  };
}

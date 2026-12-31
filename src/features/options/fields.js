/* Nối ô nhập có sẵn trong trang với các mục cài đặt */

import { cleanText } from '../../core/util/text.js';
import { $ } from '../../ui/static-page.js';

const TYPING_MS = 400; // ngừng gõ bao lâu thì lưu

export function clampInt(v, min, max, fallback) {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

/* Kiểu ô: read(ô) -> giá trị để lưu, show(ô, giá trị đang lưu) */
export const check = (sel) => ({ sel, read: (el) => el.checked, show: (el, v) => { el.checked = !!v; } });
export const choice = (sel) => ({ sel, read: (el) => el.value, show: (el, v) => { el.value = String(v); } });
export const number = (sel, min, max, fallback) => ({ ...choice(sel), read: (el) => clampInt(el.value, min, max, fallback) });
/** Ô nhiều dòng: tự lưu trong lúc gõ */
export const longText = (sel, max) => ({ ...choice(sel), autosave: true, read: (el) => cleanText(el.value, max) });

/** fields: { mục cài đặt: kiểu ô }. Trả { fill() } để vẽ lại theo cài đặt đang lưu */
export function bindFields(state, fields) {
  let typing = null; // ô đang gõ dở thì không ghi đè, để con trỏ khỏi nhảy
  const bound = Object.entries(fields).map(([key, f]) => ({ ...f, key, el: $(f.sel) }));
  for (const { key, el, read, autosave } of bound) {
    let timer = 0;
    const save = () => { timer = 0; state.save({ [key]: read(el) }); };
    el.addEventListener('input', () => {
      typing = el;
      if (!autosave) return;
      clearTimeout(timer);
      timer = setTimeout(save, TYPING_MS);
    });
    el.addEventListener('change', () => {
      typing = null;
      if (autosave && !timer) return; // đã lưu trong lúc gõ
      clearTimeout(timer);
      save();
    });
  }
  return {
    fill() { for (const f of bound) if (f.el !== typing) f.show(f.el, state.settings[f.key]); }
  };
}

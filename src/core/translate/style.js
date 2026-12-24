/* Phong cách và mẫu dịch người dùng chọn -> lời dặn cho AI */

import { TRANSLATE_STYLES } from '../settings/defaults.js';
import { clean, quote } from '../util/text.js';

/** Đoạn prompt mô tả phong cách dịch: phong cách đã chọn + hướng dẫn thêm (nếu có) */
export function stylePrompt(settings, overrides) {
  const o = overrides || {};
  const key = TRANSLATE_STYLES[o.style] ? o.style
    : (TRANSLATE_STYLES[settings && settings.translateStyle] ? settings.translateStyle : 'natural');
  const style = TRANSLATE_STYLES[key] || TRANSLATE_STYLES.natural;
  const instr = clean(o.instructions !== undefined ? o.instructions : (settings && settings.translateInstructions), 1000);
  let out = style.prompt || '';
  if (instr) out += (out ? '\n' : '') + `Extra instructions from the learner (follow them): ${quote(instr)}`;
  return out.trim();
}

/** Quy tắc mẫu dịch cho trường "detail" */
export const templateRule = (template) =>
  `"detail" must follow this template exactly, one line per template line, replace the <...> parts, keep the labels, write in Vietnamese:\n${template}`;

/** Cách dịch đang dùng; `o` là phần người dùng thử tạm (trang cài đặt) */
export function styleOf(settings, o = {}) {
  const key = TRANSLATE_STYLES[o.style] ? o.style : (TRANSLATE_STYLES[settings.translateStyle] ? settings.translateStyle : 'natural');
  const instructions = clean(o.instructions !== undefined ? o.instructions : settings.translateInstructions, 1000);
  return { key, instructions, prompt: stylePrompt(settings, { style: key, instructions }) };
}

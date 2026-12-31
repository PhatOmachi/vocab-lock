/* Đổi mã lỗi HTTP của nhà cung cấp AI thành câu dễ hiểu */

import { AppError } from '../net/http.js';
import { llmName } from './config.js';

export function httpErr(c, status, body) {
  const who = llmName(c);
  if (status === 401 || status === 403 || (status === 400 && /api[ _-]?key/i.test(body))) {
    return new AppError('auth', `API key của ${who} không hợp lệ (hoặc tài khoản chưa có quyền).`);
  }
  if (status === 404) return new AppError('notfound', `${who}: không tìm thấy — kiểm tra lại Base URL hoặc tên model.`);
  if (status === 402) return new AppError('quota', `${who}: tài khoản hết tiền / hết hạn mức.`);
  if (status === 429) return new AppError('quota', `${who} báo hết lượt hoặc gọi quá nhiều, thử lại sau ít phút.`);
  let detail = '';
  try {
    const j = JSON.parse(body);
    detail = (j.error && (j.error.message || (typeof j.error === 'string' ? j.error : ''))) || j.message || (typeof j.detail === 'string' ? j.detail : '') || ''; // detail: máy chủ viết bằng FastAPI
  } catch (e) { /* bỏ qua */ }
  return new AppError('http', `${who} lỗi ${status}${detail ? `: ${String(detail).slice(0, 160)}` : ''}.`);
}

/** Model không đọc được ảnh: request có ảnh và phản hồi lỗi nhắc tới image/vision/multimodal… */
const NO_VISION_RE = /image|vision|multimodal|multi-modal|modalit|content.*(type|part)|unsupported.*(input|content)|does not support/i;
export function apiErr(c, res, text, hasImages) {
  // Chỉ xét lỗi "request không hợp lệ" — 401/403/429 (key, quota) không phải do thiếu thị giác
  if (hasImages && [400, 415, 422, 500].includes(res.status) && NO_VISION_RE.test(text)) {
    return new AppError('no-vision', `Model "${c.model}" không đọc được ảnh. Chọn model có thị giác (vd. Gemini Flash, GPT-4o-mini, Claude).`);
  }
  return httpErr(c, res.status, text);
}

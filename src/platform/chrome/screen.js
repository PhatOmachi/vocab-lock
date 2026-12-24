/* Chụp một vùng của tab đang hiện */

import { AppError } from '../../core/net/http.js';
import { bufToB64 } from '../../core/util/bytes.js';

const captureErr = () => new AppError('capture', 'Không chụp được trang này (trang hệ thống, PDF hoặc trang bị chặn).');

/** Chụp ảnh tab đang hiện, cắt đúng vùng người dùng kéo (CSS px), thu nhỏ nếu quá lớn, trả JPEG base64 */
export async function captureRegion(tab, m) {
  if (!tab) throw captureErr();
  const r = (m && m.rect) || {};
  const x = Number(r.x), y = Number(r.y), w = Number(r.w), h = Number(r.h), vw = Number(m && m.vw);
  if (![x, y, w, h, vw].every(Number.isFinite) || vw <= 0) throw new AppError('capture', 'Vùng chọn không hợp lệ.');
  if (w < 12 || h < 12) throw new AppError('capture', 'Vùng chọn quá nhỏ — kéo một khung lớn hơn.');

  // captureVisibleTab phải chạy trước mọi việc chờ khác để ảnh chụp không dính spinner của trang
  let dataUrl;
  try {
    dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  } catch (e) {
    throw captureErr();
  }
  let bitmap;
  try {
    bitmap = await createImageBitmap(await (await fetch(dataUrl)).blob());
  } catch (e) {
    throw captureErr();
  }

  // Hệ số thật lấy từ ảnh chụp (đừng tin dpr — zoom trang làm lệch)
  const sx = bitmap.width / vw;
  // Lấy phần giao của vùng chọn với ảnh chụp (vùng có thể lấn ra ngoài khung nhìn)
  const clampX = (v) => Math.max(0, Math.min(bitmap.width, Math.round(v)));
  const clampY = (v) => Math.max(0, Math.min(bitmap.height, Math.round(v)));
  const cx = Math.min(clampX(x * sx), bitmap.width - 1), cy = Math.min(clampY(y * sx), bitmap.height - 1);
  const cw = Math.max(1, clampX((x + w) * sx) - cx);
  const ch = Math.max(1, clampY((y + h) * sx) - cy);
  let ow = cw, oh = ch;
  const long = Math.max(cw, ch);
  if (long > 1600) { const k = 1600 / long; ow = Math.max(1, Math.round(cw * k)); oh = Math.max(1, Math.round(ch * k)); }

  const toB64 = async (cv) => bufToB64(await (await cv.convertToBlob({ type: 'image/jpeg', quality: 0.85 })).arrayBuffer());
  let b64, sq = '';
  try {
    const cv = new OffscreenCanvas(ow, oh);
    cv.getContext('2d').drawImage(bitmap, cx, cy, cw, ch, 0, 0, ow, oh);
    b64 = await toB64(cv);
    // Bản gửi cho AI: đệm trắng thành hình vuông — ảnh dài/dẹt làm model đoán lệch vị trí chữ
    if (ow !== oh) {
      const side = Math.max(ow, oh), sc = new OffscreenCanvas(side, side), g = sc.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, side, side);
      g.drawImage(cv, 0, 0);
      sq = await toB64(sc);
    }
  } catch (e) {
    throw captureErr();
  } finally {
    if (bitmap && bitmap.close) bitmap.close();
  }

  return { b64, sq, width: ow, height: oh };
}

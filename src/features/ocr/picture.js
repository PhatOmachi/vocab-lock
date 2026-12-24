/* Ảnh vùng đã chụp kèm bản dịch: vẽ lên trang, sao chép, tải về */

import { h } from '../../ui/dom.js';
import { layout, shouldList } from './boxes.js';
import { drawTranslation } from './draw.js';

const loadImage = (src) => new Promise((resolve) => {
  if (!src) return resolve(null);
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = src;
});
const list = (a, ok) => (Array.isArray(a) ? a : []).filter(ok);

/** r: kết quả aiOcr; rect: vùng trên trang. null nếu ảnh hỏng */
export async function readPicture(r, rect) {
  const img = await loadImage(r.image);
  if (!img) return null;
  const blocks = list(r.blocks, (b) => b && typeof b === 'object');
  const joined = (key) => blocks.map((b) => b[key] || '').filter(Boolean).join('\n');
  const width = img.naturalWidth || r.width || 1, height = img.naturalHeight || r.height || 1;
  const picture = {
    img, width, height, scale: width / Math.max(1, rect.w), blocks,
    words: list(r.words, (w) => w && w.en),
    text: typeof r.fullText === 'string' ? r.fullText : joined('en'),
    vi: typeof r.fullVi === 'string' ? r.fullVi : joined('vi'),
    preferList: shouldList(blocks, rect),
    boxes: [], colors: []
  };
  const canvas = blankCanvas(picture), ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  let pixels = null;
  try { pixels = ctx.getImageData(0, 0, width, height); } catch (e) { /* ảnh không cho đọc điểm ảnh */ }
  Object.assign(picture, layout(blocks, pixels, picture));
  return picture;
}

function blankCanvas({ width, height }) {
  const c = h('canvas', { class: 'ocrlayer', 'aria-hidden': 'true' });
  c.width = width;
  c.height = height;
  return c;
}

export function paint(canvas, picture, translated) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(picture.img, 0, 0);
  if (translated) drawTranslation(ctx, picture);
}

/** Lớp ảnh phủ đúng lên vùng đã chọn */
export function pictureLayer(picture, rect) {
  const c = blankCanvas(picture);
  c.style.width = `${rect.w}px`;
  c.style.height = `${rect.h}px`;
  return c;
}

function toBlob(picture) {
  const c = blankCanvas(picture);
  paint(c, picture, true);
  return new Promise((resolve) => {
    try { c.toBlob(resolve, 'image/png'); } catch (e) { resolve(null); }
  });
}

export async function copyPicture(picture) {
  if (typeof ClipboardItem === 'undefined' || !navigator.clipboard || !navigator.clipboard.write) return false;
  const blob = await toBlob(picture);
  if (!blob) return false;
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch (e) { return false; }
}

export async function downloadPicture(picture) {
  const blob = await toBlob(picture);
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: `vocab-lock-dich-${Date.now()}.png` });
  a.style.display = 'none';
  (document.body || document.documentElement).appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}

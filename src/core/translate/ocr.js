/* Đọc và dịch chữ trong ảnh chụp một vùng màn hình */

import { clean } from '../util/text.js';

const ocrPrompt = (W, H) =>
`You are an OCR + English→Vietnamese translator for a language learner.
The image is a screenshot region (${W}×${H} px). Find every block of readable text (a block = one paragraph, one line of a UI label, one cell or one heading — never single words unless isolated).
Return ONLY JSON:
{"blocks":[{"box_2d":[ymin,xmin,ymax,xmax],"en":"...","vi":"..."}],"words":[{"en":"...","vi":"..."}]}
Rules:
- box_2d: integers normalized 0–1000 relative to the image (y first), tight around the block's text.
- en: the original text exactly as shown (keep line breaks as "\\n"). If the text is already Vietnamese or not translatable (numbers, code, brand names), set vi equal to en.
- vi: natural Vietnamese translation of that block, similar length.
- Order blocks top-to-bottom, left-to-right. At most 60 blocks.
- words: up to 6 useful English words/phrases from the image worth learning, "vi" = short Vietnamese meaning.
- If there is no readable text, return {"blocks":[],"words":[]}.`;

/** img: { b64, sq, width, height } — ảnh JPEG; sq = bản đệm trắng thành hình vuông ('' nếu ảnh đã vuông) */
export const createOcr = ({ ask }) => async function readImage(img) {
  // Có bản đệm vuông (img.sq) thì gửi bản đó, rồi đổi khung về tỉ lệ ảnh gốc
  const W = img.sq ? Math.max(img.width, img.height) : img.width, H = img.sq ? W : img.height;
  const r0 = await ask(ocrPrompt(W, H), { timeout: 45000, feature: 'ocr', images: [{ mime: 'image/jpeg', data: img.sq || img.b64 }], maxTokens: 4096 });
  const r = r0 && typeof r0 === 'object' ? r0 : {};

  const clampBox = (b) => {
    if (!Array.isArray(b) || b.length < 4) return null;
    const n = b.slice(0, 4).map((v, i) => Number(v) * (i % 2 ? W / img.width : H / img.height));
    if (!n.every(Number.isFinite)) return null;
    const cut = (v) => Math.max(0, Math.min(1000, Math.round(v)));
    const ymin = Math.min(cut(n[0]), cut(n[2])), ymax = Math.max(cut(n[0]), cut(n[2]));
    const xmin = Math.min(cut(n[1]), cut(n[3])), xmax = Math.max(cut(n[1]), cut(n[3]));
    return ymax - ymin > 0 && xmax - xmin > 0 ? [ymin, xmin, ymax, xmax] : null;
  };
  const blocks = (Array.isArray(r.blocks) ? r.blocks : []).slice(0, 60).map((b) => {
    b = b || {};
    return { box: clampBox(b.box_2d || b.box || b.bbox), en: clean(b.en, 1000), vi: clean(b.vi, 1000) };
  }).filter((b) => b.en || b.vi);
  const words = (Array.isArray(r.words) ? r.words : []).slice(0, 6).map((w) => {
    w = w || {};
    return { en: clean(w.en, 120), vi: clean(w.vi, 120) };
  }).filter((w) => w.en);
  if (!blocks.length) return { ok: false, code: 'empty', error: 'Không thấy chữ nào trong vùng đã chọn.' };
  return {
    ok: true, blocks, words,
    fullText: blocks.map((b) => b.en).filter(Boolean).join('\n'),
    fullVi: blocks.map((b) => b.vi).filter(Boolean).join('\n')
  };
};

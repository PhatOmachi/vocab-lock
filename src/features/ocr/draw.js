/* Vẽ bản dịch đè lên ảnh, đúng chỗ chữ gốc */

const FONT = 'system-ui, "Segoe UI", Roboto, Arial, sans-serif';

function wrap(ctx, text, maxW) {
  const out = [];
  for (const para of String(text || '').split('\n')) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) { out.push(''); continue; }
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(test).width > maxW) { out.push(line); line = word; }
      else line = test;
    }
    if (line) out.push(line);
  }
  return out;
}

function ellipsize(ctx, line, maxW) {
  if (ctx.measureText(line).width <= maxW) return line;
  let s = line;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxW) s = s.slice(0, -1);
  return `${s}…`;
}

/** picture: { width, height, scale, blocks, boxes, colors } (xem boxes.js) */
export function drawTranslation(ctx, picture) {
  const { width: W, height: H, scale, blocks, boxes, colors } = picture;
  const pad = Math.max(1, Math.round(2 * scale));
  // Tô hết nền trước rồi mới viết chữ, để nền khối sau không đè lên chữ khối trước
  boxes.forEach((p, i) => {
    if (!p) return;
    const col = colors[i];
    ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
    ctx.fillRect(p.x0 - pad, p.y0 - pad, p.x1 - p.x0 + pad * 2, p.y1 - p.y0 + pad * 2);
  });
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i], p = boxes[i];
    if (!b || !p) continue;
    const { x0, y0 } = p, bh = p.y1 - y0, bw = Math.min(W - x0, p.x1 - x0 + (p.room || 0));
    const col = colors[i];
    const text = String(b.vi || b.en || '').trim();
    if (!text) continue;
    const lum = (0.2126 * col[0] + 0.7152 * col[1] + 0.0722 * col[2]) / 255;
    ctx.fillStyle = lum > 0.55 ? '#111' : '#fff';
    ctx.textBaseline = 'top';
    const enLines = Math.max(1, String(b.en || '').split('\n').length);
    const minFs = Math.max(9 * scale, 1);
    // Bản dịch dài hơn bản gốc: được dùng thêm tối đa 2 dòng trống bên dưới, miễn không chạm khối khác
    let maxH = bh * 1.3;
    if (p.lineH) {
      const below = boxes.filter((q) => q && q !== p && q.y0 >= p.y1 && q.x0 < x0 + bw && q.x1 > x0).map((q) => q.y0 - pad);
      maxH = Math.max(maxH, Math.min(H, bh + y0 + p.lineH * 3, ...below) - y0);
    }
    let fs = Math.max(minFs, p.lineH ? p.lineH / (/[gjpqy(),;]/.test(b.en) ? 0.97 : 0.74)
      : Math.min((bh / enLines) * 0.8, bh * 0.95)); // lineH = chiều cao nét chữ gốc; chữ không có đuôi (On, Off) thì nét chỉ cao ~3/4 cỡ chữ
    let lines, lh, maxLines;
    for (;;) {
      ctx.font = `${fs}px ${FONT}`;
      lines = wrap(ctx, text, bw);
      lh = fs * 1.25;
      maxLines = Math.max(1, Math.floor(maxH / lh));
      if (lines.length <= maxLines || fs <= minFs) break;
      fs = Math.max(minFs, fs - Math.max(0.5, fs * 0.08));
    }
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = ellipsize(ctx, `${lines[maxLines - 1]} …`, bw); // luôn báo là còn chữ bị cắt
    }
    const totalH = lines.length * lh;
    let ty = y0 + (bh - totalH) / 2; // 1 dòng: canh giữa nét chữ gốc
    if (lines.length > 1 && (ty < y0 || ty + totalH > y0 + maxH)) ty = y0;
    for (let n = 0; n < lines.length; n++) ctx.fillText(lines[n], x0, ty + n * lh);
  }
}

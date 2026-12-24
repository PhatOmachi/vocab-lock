/* Khung chữ trên ảnh: AI chỉ đoán gần đúng nên nắn lại theo nét chữ thật. Chỉ tính toán trên mảng điểm ảnh, không chạm DOM.
   Khung: { x0, y0, x1, y1, lineH, room } tính bằng px ảnh; lineH = chiều cao nét chữ, room = chỗ trống bên phải */

const WHITE = [255, 255, 255];

/** Tỉ lệ chồng nhau của hai khung [y0, x0, y1, x1] */
function overlap(a, b) {
  const iw = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const ih = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));
  const inter = iw * ih;
  if (!inter) return 0;
  const areaA = Math.max(0, a[3] - a[1]) * Math.max(0, a[2] - a[0]);
  const areaB = Math.max(0, b[3] - b[1]) * Math.max(0, b[2] - b[0]);
  return inter / (areaA + areaB - inter || 1);
}

/** Nên xem dạng danh sách: không có khung hợp lệ, quá nhiều khung chồng nhau, hoặc vùng quá nhỏ */
export function shouldList(blocks, rect) {
  const boxes = blocks.map((b) => b.box).filter((b) => Array.isArray(b) && b.length === 4 && b[2] > b[0] && b[3] > b[1]);
  if (!boxes.length || rect.w < 60 || rect.h < 24) return true;
  let pairs = 0, clash = 0;
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => { pairs++; if (overlap(a, b) > 0.5) clash++; }));
  return pairs > 0 && clash / pairs > 0.4;
}

/** Màu trung vị của các điểm ảnh viền ngoài khung */
function edgeColor({ data, width: W, height: H }, { x0, y0, x1, y1 }, pad) {
  const xs = Math.max(0, Math.floor(x0) - pad), xe = Math.min(W - 1, Math.ceil(x1) + pad);
  const ys = Math.max(0, Math.floor(y0) - pad), ye = Math.min(H - 1, Math.ceil(y1) + pad);
  const rs = [], gs = [], bs = [];
  const take = (x, y) => {
    const i = (y * W + x) * 4;
    rs.push(data[i]); gs.push(data[i + 1]); bs.push(data[i + 2]);
  };
  for (let x = xs; x <= xe; x++) { take(x, ys); if (ye !== ys) take(x, ye); }
  for (let y = ys + 1; y < ye; y++) { take(xs, y); if (xe !== xs) take(xe, y); }
  if (!rs.length) return WHITE;
  const med = (arr) => { arr.sort((p, q) => p - q); return arr[arr.length >> 1]; };
  return [med(rs), med(gs), med(bs)];
}

/**
 * Nắn khung theo nét chữ thật (AI đoán lệch vài px tới nửa dòng), null nếu không thấy chữ.
 * Nét chữ = chỗ độ sáng đổi đột ngột theo chiều ngang (dùng được cả trên nền chuyển màu; đường kẻ ngang bị bỏ qua).
 */
function snap({ data, width: W, height: H }, b, scale) {
  const lum = (x, y) => { const i = (y * W + x) * 4; return (data[i] * 3 + data[i + 1] * 6 + data[i + 2]) / 10; };
  const edge = (x, y) => Math.abs(lum(x + 1, y) - lum(x, y)) > 22;
  const bh = b.y1 - b.y0, m = Math.max(4 * scale, Math.min(bh * 0.6, 14 * scale));
  const xa = Math.max(0, Math.floor(b.x0)), xb = Math.min(W - 2, Math.ceil(b.x1));
  const ya = Math.max(0, Math.floor(b.y0 - m)), yb = Math.min(H - 1, Math.ceil(b.y1 + m));
  const runs = [];
  let cur = null;
  for (let y = ya; y <= yb; y++) {
    let n = 0;
    for (let x = xa; x <= xb && n < 2; x++) if (edge(x, y)) n++;
    if (n >= 2) {
      if (cur && y - cur.b <= 1 + Math.round(scale)) cur.b = y;
      else runs.push(cur = { a: y, b: y });
    }
  }
  const lines = runs.filter((r) => r.b - r.a + 1 >= 5 * scale)
    .map((r) => ({ ...r, h: r.b - r.a + 1, over: Math.min(r.b + 1, b.y1) - Math.max(r.a, b.y0) }));
  if (!lines.length) return null;
  let pick = lines.filter((r) => r.over >= r.h * 0.5);
  if (!pick.length) pick = [lines.reduce((p, r) => (r.over > p.over ? r : p))];
  const y0 = pick[0].a, y1 = pick[pick.length - 1].b + 1;
  const hs = pick.map((r) => r.h).sort((p, q) => p - q), lineH = hs[hs.length >> 1];

  const ink = (x) => { for (const r of pick) for (let y = r.a; y <= r.b; y++) if (edge(x, y)) return true; return false; };
  const gap = lineH * 0.8;
  let x0 = xa, x1 = xb;
  while (x0 < x1 && !ink(x0)) x0++;
  while (x1 > x0 && !ink(x1)) x1--;
  for (let x = x0 - 1; x >= 0 && x0 - x <= gap; x--) if (ink(x)) x0 = x;
  for (let x = x1 + 1; x < W - 1 && x - x1 <= gap; x++) if (ink(x)) x1 = x;
  let free = x1 + 1;
  while (free < W - 1 && free - x1 < (x1 - x0) * 0.6 && !ink(free)) free++;
  return { x0, y0, x1: x1 + 2, y1, lineH, room: Math.max(0, free - x1 - gap) };
}

/** Dòng chữ gốc nằm sát một khối, thẳng lề trái mà không khối nào che: coi là dòng AI bỏ sót khung, gộp vào khối đó */
function grow(pixels, boxes, scale) {
  const hit = (a, b) => Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) && Math.min(a.y1, b.y1) > Math.max(a.y0, b.y0);
  for (const p of boxes) {
    if (!p || !p.lineH) continue;
    for (const up of [true, false]) {
      for (let n = 0; n < 4; n++) {
        const L = p.lineH, y0 = up ? p.y0 - L * 1.7 : p.y1 + L * 0.2;
        if (y0 + L * 1.5 < 0 || y0 > pixels.height) break;
        const c = snap(pixels, { x0: p.x0, x1: p.x1, y0, y1: y0 + L * 1.5 }, scale);
        if (!c) break;
        const gap = up ? p.y0 - c.y1 : c.y0 - p.y1;
        if (gap < 0 || gap > L * 1.1 || c.lineH < L * 0.7 || c.lineH > L * 1.4 || Math.abs(c.x0 - p.x0) > L) break;
        if (boxes.some((q) => q && q !== p && hit(q, c))) break;
        p.y0 = Math.min(p.y0, c.y0); p.y1 = Math.max(p.y1, c.y1); p.x1 = Math.max(p.x1, c.x1); p.room = Math.min(p.room, c.room);
      }
    }
  }
}

/**
 * Khung và màu nền của từng khối chữ.
 * blocks[i].box: [ymin, xmin, ymax, xmax] theo thang 0–1000; pixels: ImageData của ảnh (null nếu không đọc được)
 */
export function layout(blocks, pixels, { width, height, scale }) {
  const boxes = blocks.map(({ box }) => {
    if (!Array.isArray(box) || box.length !== 4) return null;
    const [ymin, xmin, ymax, xmax] = box;
    const p = { x0: (xmin / 1000) * width, y0: (ymin / 1000) * height, x1: (xmax / 1000) * width, y1: (ymax / 1000) * height };
    if (p.x1 - p.x0 < 1 || p.y1 - p.y0 < 1) return null;
    return (pixels && snap(pixels, p, scale)) || p;
  });
  if (pixels) grow(pixels, boxes, scale);
  const pad = Math.max(1, Math.round(2 * scale));
  return { boxes, colors: boxes.map((p) => (pixels && p ? edgeColor(pixels, p, pad) : WHITE)) };
}

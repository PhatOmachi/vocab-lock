export const MARGIN = 8; // cách mép màn hình và cách chữ
const M = MARGIN;

/**
 * Đặt hộp cạnh vùng chữ `rect` (toạ độ khung nhìn). Không có rect hoặc không đủ chỗ thì nằm góc trên bên phải;
 * pin: không đủ chỗ vẫn bám theo chữ, chỉ sát mép trên
 */
export function placeNear(card, rect, { pin = false } = {}) {
  if (!card) return;
  const vw = window.innerWidth, vh = window.innerHeight;
  const w = card.offsetWidth || 360, hgt = card.offsetHeight || 200;
  const at = (left, top) => { card.style.left = `${left}px`; card.style.top = `${top}px`; };
  const corner = () => at(Math.max(M, vw - w - 16), 16);
  if (!rect) return corner();
  const above = rect.top - hgt - M;
  let top = rect.bottom + M;
  if (rect.above && above >= M) top = above; // phụ đề video: ưu tiên hiện phía trên
  if (top + hgt > vh - M) {
    if (above < M && !pin) return corner();
    top = Math.max(M, above);
  }
  at(Math.max(M, Math.min(rect.left, vw - w - M)), top);
}

/** Giữ nguyên chỗ, chỉ đẩy lên khi hộp lố mép dưới */
export function keepInside(card) {
  const r = card.getBoundingClientRect(), over = r.bottom - (window.innerHeight - M);
  if (over > 0) card.style.top = `${Math.max(M, r.top - over)}px`;
}

/** placeNear nhưng tối đa mỗi 150 ms, để hộp không rung khi chữ chảy dần */
export function createPlacer(card, rect, every = 150) {
  let last = 0, timer = null, held = false;
  const now = () => {
    clearTimeout(timer);
    timer = null;
    last = Date.now();
    if (held) keepInside(card);
    else placeNear(card, rect);
  };
  return {
    now,
    soon() {
      const wait = every - (Date.now() - last);
      if (wait <= 0) now();
      else if (!timer) timer = setTimeout(now, wait);
    },
    /** Người dùng vừa tự chỉnh hộp: từ giờ không dời về cạnh chữ nữa */
    hold() { held = true; },
    stop() { clearTimeout(timer); timer = null; }
  };
}

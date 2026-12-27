/* Những gì cần biết về trang YouTube: trình phát, video đang xem, nút phụ đề. YouTube đổi giao diện thì sửa ở đây.
   Chọn theo đường dẫn chứ không dò xem có trình phát nào: trang Shorts vẫn giữ #movie_player ẩn, và ngược lại. */

const MASTHEAD = 56, SLOT = 78; // chiều cao thanh tìm kiếm, và của một nút trong cột Shorts (px)
const $ = (sel) => document.querySelector(sel);

export const isShorts = () => location.pathname.startsWith('/shorts/');
const playerId = () => (isShorts() ? 'shorts-player' : 'movie_player');

export const player = () => document.getElementById(playerId());
export const videoEl = () => $(`#${playerId()} video`);
export function videoId() {
  if (isShorts()) return location.pathname.split('/')[2];
  return location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') || '' : '';
}
export const inAd = () => { const p = player(); return !!p && p.classList.contains('ad-showing'); };

/** Nút CC: on = đang bật; off = có nút và đang tắt (Shorts, và video không có phụ đề, thì không có nút) */
export const cc = {
  get el() { return isShorts() ? null : $('#movie_player .ytp-subtitles-button'); },
  get on() { const b = cc.el; return !!b && b.getAttribute('aria-pressed') === 'true'; },
  get off() { const b = cc.el; return !!b && b.getAttribute('aria-pressed') === 'false'; },
  click() { const b = cc.el; if (b) b.click(); }
};

/**
 * Chỗ đặt nút của mình: { bar, before, kind } hoặc null. kind: 'player' = thanh điều khiển; Shorts thì 'column' = cột nút bên phải,
 * hoặc 'corner' = hàng nút trên góc hình khi cửa sổ thấp, phía trên nút Thích hết chỗ (cột neo ở đáy nên chèn thêm thì nút Thích vẫn đứng yên).
 */
export function controlSlot() {
  if (isShorts()) {
    const bar = [...document.querySelectorAll('reel-action-bar-view-model')].find((x) => x.offsetWidth);
    if (!bar) return null;
    const like = bar.querySelector('like-button-view-model');
    const corner = like && like.getBoundingClientRect().top < SLOT + MASTHEAD && $('ytd-shorts-player-controls #right-controls');
    return corner ? { bar: corner, before: corner.firstChild, kind: 'corner' } : { bar, before: bar.firstChild, kind: 'column' };
  }
  const b = cc.el, bar = b ? b.parentNode : $('#movie_player .ytp-right-controls');
  return bar && { bar, before: b || bar.firstChild, kind: 'player' };
}

/** Phần đáy trình phát bị che (px): thanh điều khiển, hoặc tên kênh và tiêu đề của Shorts */
export function coveredBottom() {
  const p = player();
  if (!isShorts()) { const bar = p.querySelector('.ytp-chrome-bottom'); return (bar && bar.offsetHeight) || 48; }
  const at = p.getBoundingClientRect();
  const tops = [...document.querySelectorAll('yt-reel-metapanel-view-model')].map((x) => x.getBoundingClientRect())
    .filter((r) => r.height && r.bottom > at.top && r.top < at.bottom).map((r) => at.bottom - r.top);
  return Math.round(Math.min(at.height / 2, Math.max(48, ...tops))); // người xem mở hết phần mô tả thì đừng đẩy phụ đề lên quá giữa hình
}
/** Phần đỉnh trình phát nên chừa ra (px): Shorts có hàng nút ở trên */
export const coveredTop = () => (isShorts() ? 72 : 12);

export function closeSettingsMenu() {
  const b = $('#movie_player .ytp-settings-button[aria-expanded="true"]');
  if (b) b.click();
}

/** Bấm lên hình thì YouTube dừng / phát: chặn lại khi cú bấm đó chỉ để đóng bảng của mình. */
export function swallowVideoClick(e) {
  if (e.target.closest && e.target.closest('.html5-video-container')) { e.stopPropagation(); e.preventDefault(); }
}

/** Ẩn phụ đề của YouTube (vẫn bật bên dưới, chỉ không vẽ ra). Trả hàm hiện lại */
export function hideNativeCaptions() {
  const css = document.createElement('style');
  css.id = 'vl-dub-css';
  css.textContent = ':is(#movie_player,#shorts-player) .ytp-caption-window-container{display:none!important}';
  document.head.append(css);
  return () => css.remove();
}

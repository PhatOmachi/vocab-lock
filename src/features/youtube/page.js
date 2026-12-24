/* Những gì cần biết về trang YouTube: trình phát, video đang xem, nút phụ đề. YouTube đổi giao diện thì sửa ở đây */

const $ = (sel) => document.querySelector(sel);

export const player = () => document.getElementById('movie_player');
export const videoEl = () => $('#movie_player video');
export const videoId = () => (location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') || '' : '');
export const inAd = () => { const p = player(); return !!p && p.classList.contains('ad-showing'); };

/** Nút CC: on = đang bật; off = có nút và đang tắt (video không có phụ đề thì không có nút) */
export const cc = {
  get el() { return $('#movie_player .ytp-subtitles-button'); },
  get on() { const b = cc.el; return !!b && b.getAttribute('aria-pressed') === 'true'; },
  get off() { const b = cc.el; return !!b && b.getAttribute('aria-pressed') === 'false'; },
  click() { const b = cc.el; if (b) b.click(); }
};

/** Chỗ đặt nút của mình trên thanh điều khiển: { bar, before } hoặc null */
export function controlSlot() {
  const b = cc.el, bar = b ? b.parentNode : $('#movie_player .ytp-right-controls');
  return bar && { bar, before: b || bar.firstChild };
}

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
  css.textContent = '#movie_player .ytp-caption-window-container{display:none!important}';
  document.head.append(css);
  return () => css.remove();
}

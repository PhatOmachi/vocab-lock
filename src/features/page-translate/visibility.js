/* Phần tử có nên dịch không */

const EXCLUDE_SEL = 'nav, aside, footer, header, form, [role="navigation"], [aria-hidden="true"]';

/** Phần tử ẩn — chỉ dựa vào thuộc tính inline + display/visibility, không dựa vào layout */
export function isHidden(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.hidden) return true;
  if (el.getAttribute && el.getAttribute('aria-hidden') === 'true') return true;
  const st = el.style;
  if (st && (st.display === 'none' || st.visibility === 'hidden')) return true;
  // Trình duyệt thật: bắt cả trường hợp tổ tiên bị ẩn (jsdom không có hàm này)
  if (typeof el.checkVisibility === 'function') {
    try {
      if (!el.checkVisibility({ visibilityProperty: true })) return true;
    } catch (e) {
      /* bỏ qua */
    }
  }
  try {
    const win = el.ownerDocument && el.ownerDocument.defaultView;
    const cs = win && win.getComputedStyle ? win.getComputedStyle(el) : null;
    if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return true;
  } catch (e) {
    /* bỏ qua */
  }
  return false;
}

/** Phần tử nằm trong vùng bị loại (nav/aside/footer/header/form/…) */
export function inExcluded(el) {
  if (!el || el.nodeType !== 1) return false;
  try {
    return !!el.closest(EXCLUDE_SEL);
  } catch (e) {
    return false;
  }
}

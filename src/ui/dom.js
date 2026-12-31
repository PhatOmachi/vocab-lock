/* Tạo phần tử bằng DOM (không dùng innerHTML để không dính CSP / Trusted Types của trang) */

/** h('div', { class, value, onclick, title… }, ...con). Thuộc tính null / false thì bỏ qua */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

/** Đang ở trong ô nhập / trình soạn thảo không? (input, textarea, select, contentEditable) */
export function inEditable(target) {
  const isField = (n) => /^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName) || n.isContentEditable;
  const ae = document.activeElement;
  if (ae && isField(ae)) return true;
  let n = target;
  if (n && n.nodeType === 3) n = n.parentElement;
  for (let i = 0; i < 5 && n; i++, n = n.parentElement) {
    if (n.nodeType === 1 && isField(n)) return true;
  }
  return false;
}

/** Phần tử nhận phím này có phải ô nhập chữ không (chỉ xét chính nó) */
export const isTyping = (t) => !!t && t.nodeType === 1 && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);

/** Chờ 2 khung hình: thay đổi vừa rồi chắc chắn đã lên màn hình */
export const afterTwoFrames = () => new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); });

/** Gọi cb khi trang đã có <html> (script chạy từ document_start) */
export function whenRoot(cb) {
  if (document.documentElement) { cb(); return; }
  const o = new MutationObserver(() => {
    if (document.documentElement) { o.disconnect(); cb(); }
  });
  o.observe(document, { childList: true });
}

/** Extension vừa cập nhật thì giao diện của bản cũ còn trên trang: bản mới báo để bản cũ tự dọn, rồi chờ tới lượt mình */
const eventName = (id) => 'vocab-lock-teardown-' + id;

export const retireOld = (id) => { document.dispatchEvent(new CustomEvent(eventName(id))); };

export function onRetire(id, teardown) {
  document.addEventListener(eventName(id), teardown);
  return () => document.removeEventListener(eventName(id), teardown);
}

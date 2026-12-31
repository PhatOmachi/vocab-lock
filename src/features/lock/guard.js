// Sự kiện bị chặn khi đang khóa (chặn ở pha capture của window, trước script của trang)
const BLOCKED = ['keydown', 'keyup', 'keypress', 'beforeinput', 'input', 'paste', 'cut', 'copy',
  'wheel', 'mousedown', 'mouseup', 'click', 'dblclick', 'auxclick', 'contextmenu',
  'pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'dragstart', 'drop', 'focusin', 'submit'];

/**
 * Chặn mọi thao tác với trang khi isLocked(). Phải gắn từ document_start để đứng trước script của trang.
 * isOurs(e): sự kiện trong giao diện của mình thì cho qua. onEscape(): trang vừa giành focus
 */
export function guardPage({ isLocked, isOurs, onEscape }) {
  const guard = (e) => {
    if (!isLocked() || isOurs(e)) return;
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
    if (e.type === 'focusin') setTimeout(onEscape, 0);
  };
  for (const t of BLOCKED) window.addEventListener(t, guard, { capture: true, passive: false });
  return () => { for (const t of BLOCKED) window.removeEventListener(t, guard, true); };
}

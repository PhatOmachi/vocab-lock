/* Các cách gọi dịch bằng chuột và bàn phím: bôi đen (hiện nút), Alt + nhấp đúp, nhấn Ctrl hai lần */

import { inEditable } from '../../ui/dom.js';
import { readSelection } from './selection.js';

const DOUBLE_MS = 400;

/** translate(data): mở bong bóng dịch; offer(data): hiện nút dịch cạnh chữ */
export function listenTriggers({ session, host, stage, saveBox }, { translate, offer }) {
  const blocked = (e) => stage.locked || saveBox.isOpen || host.hasEvent(e);
  const trigger = () => session.settings.translateTrigger || 'altdblclick';
  const translateSelection = () => {
    const data = readSelection(host.contains);
    if (data) translate(data);
    return !!data;
  };

  function onMouseUp(e) {
    if (e.button !== 0 || !session.settings.quickTranslate || !session.caps.llm || blocked(e)) return;
    const data = readSelection(host.contains);
    if (data) offer(data);
  }

  function onDblClick(e) {
    if (trigger() !== 'altdblclick' || !e.altKey || !session.caps.llm || blocked(e) || inEditable(e.target)) return;
    if (translateSelection()) e.preventDefault();
  }

  // Nhấn Ctrl hai lần: mỗi lần phải là nhấn rồi thả riêng phím Ctrl, không kèm phím hay chuột nào
  let down = false, tapAt = 0;
  const reset = () => { down = false; tapAt = 0; };

  function onKeyDown(e) {
    if (e.key !== 'Control' || trigger() !== 'ctrldouble') return reset();
    if (e.repeat) return;
    if (blocked(e)) return reset();
    down = true;
  }

  function onKeyUp(e) {
    if (e.key !== 'Control' || !down) return;
    down = false;
    if (trigger() !== 'ctrldouble' || !session.caps.llm || blocked(e) || inEditable(document.activeElement)) { tapAt = 0; return; }
    const prev = tapAt;
    tapAt = Date.now();
    if (prev && tapAt - prev <= DOUBLE_MS && translateSelection()) tapAt = 0;
  }

  const LISTEN = [['mouseup', onMouseUp], ['mousedown', reset], ['dblclick', onDblClick], ['keydown', onKeyDown], ['keyup', onKeyUp]];
  for (const [t, fn] of LISTEN) document.addEventListener(t, fn, true);
  return () => { for (const [t, fn] of LISTEN) document.removeEventListener(t, fn, true); };
}

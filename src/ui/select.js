/* Dropdown và combobox kiểu Atlassian, thay cho <select> / <datalist> mặc định của trình duyệt.
   <select> gốc vẫn giữ (ẩn đi) làm nơi lưu giá trị, nên bên ngoài vẫn dùng .value và sự kiện "change" như bình thường. */

import { h } from './dom.js';
import { icon } from './icon.js';

const nativeValue = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
let openMenu = null;
let lastId = 0;

// Bấm ra ngoài / đổi kích thước cửa sổ thì đóng menu đang mở (cuộn trang thì menu đi theo ô nhập)
document.addEventListener('mousedown', (e) => {
  if (openMenu && !openMenu.root.contains(e.target)) openMenu.close();
}, true);
window.addEventListener('resize', () => openMenu && openMenu.close());

/** Cuộn trong menu tới mục, không làm cuộn cả trang */
function scrollIntoMenu(menu, option) {
  const top = option.offsetTop, bottom = top + option.offsetHeight;
  if (top < menu.scrollTop) menu.scrollTop = top;
  else if (bottom > menu.scrollTop + menu.clientHeight) menu.scrollTop = bottom - menu.clientHeight;
}

function chevron() {
  const svg = icon('chevron', 16);
  svg.classList.add('dd-chev');
  return svg;
}

function optionRow(menu, it, i, selected, onPick) {
  const isSelected = it.value === selected;
  const row = h('div', {
    class: 'dd-opt' + (isSelected ? ' selected' : ''), id: `${menu.id}-o${i}`, 'data-value': it.value, role: 'option', 'aria-selected': String(isSelected),
    onmousedown: (e) => e.preventDefault(), // giữ focus ở ô đang dùng
    onclick: () => onPick(it)
  }, h('div', { class: 'dd-body' }, h('div', { class: 'dd-t' }, it.label || it.value), it.desc ? h('div', { class: 'dd-d' }, it.desc) : null));
  if (isSelected) {
    const tick = icon('check', 16);
    tick.classList.add('dd-check');
    row.append(tick);
  }
  return row;
}

/**
 * Menu gắn vào ô `root`; focusEl: phần tử giữ tiêu điểm trong lúc menu mở.
 * Mục: { value, label, desc }
 */
function createMenu(root, focusEl) {
  const menu = h('div', { class: 'dd-menu', role: 'listbox', id: `dd-menu-${++lastId}`, hidden: true });
  focusEl.setAttribute('aria-controls', menu.id);
  root.append(menu);
  let rows = [], items = [], active = -1;

  /** Mở xuống dưới, hết chỗ thì mở lên trên */
  function place() {
    menu.classList.remove('up');
    const r = root.getBoundingClientRect(), below = window.innerHeight - r.bottom;
    if (below < Math.min(menu.scrollHeight, 300) + 12 && r.top > below) menu.classList.add('up');
  }

  const ctl = {
    root,
    get isOpen() { return !menu.hidden; },
    get count() { return rows.length; },
    /** Mục đang tô sáng */
    get current() { return items[active]; },
    show(list, selected, onPick, emptyText) {
      if (openMenu && openMenu !== ctl) openMenu.close();
      items = list;
      rows = items.map((it, i) => optionRow(menu, it, i, selected, (picked) => { ctl.close(); onPick(picked); }));
      menu.replaceChildren(...(rows.length ? rows : [h('div', { class: 'dd-empty' }, emptyText || 'Không có lựa chọn nào')]));
      menu.hidden = false;
      root.classList.add('open');
      focusEl.setAttribute('aria-expanded', 'true');
      place();
      openMenu = ctl;
      const at = items.findIndex((x) => x.value === selected);
      ctl.setActive(Math.max(0, at), at >= 0);
    },
    close() {
      menu.hidden = true;
      root.classList.remove('open');
      focusEl.setAttribute('aria-expanded', 'false');
      focusEl.removeAttribute('aria-activedescendant');
      if (openMenu === ctl) openMenu = null;
    },
    setActive(i, scroll = true) {
      active = i;
      rows.forEach((row, j) => row.classList.toggle('active', j === i));
      if (!rows[i]) return;
      focusEl.setAttribute('aria-activedescendant', rows[i].id);
      if (scroll) scrollIntoMenu(menu, rows[i]);
    },
    move(step) {
      if (rows.length) ctl.setActive((active + step + rows.length) % rows.length);
    }
  };
  menu.addEventListener('mousemove', (e) => {
    const i = rows.indexOf(e.target.closest('.dd-opt'));
    if (i >= 0 && i !== active) ctl.setActive(i, false);
  });
  return ctl;
}

/** Biến <select> nằm trong .tf thành dropdown */
export function enhanceSelect(select) {
  const root = select.closest('.tf');
  root.classList.add('dd', 'dd-select');
  select.classList.add('dd-native');
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');

  const label = h('span', { class: 'dd-value' });
  const button = h('button', { type: 'button', class: 'dd-trigger', id: `${select.id}-dd`, 'aria-haspopup': 'listbox', 'aria-expanded': 'false' }, label, chevron());
  root.append(button);
  const title = document.querySelector(`label[for="${select.id}"]`);
  if (title) title.htmlFor = button.id;
  const menu = createMenu(root, button);

  const refresh = () => {
    const o = select.options[select.selectedIndex];
    label.textContent = o ? o.textContent : '';
    label.classList.toggle('placeholder', !o);
  };
  // Gán .value bằng code cũng cập nhật nhãn hiển thị
  Object.defineProperty(select, 'value', {
    configurable: true,
    get() { return nativeValue.get.call(this); },
    set(v) { nativeValue.set.call(this, v); refresh(); }
  });
  new MutationObserver(refresh).observe(select, { childList: true, subtree: true, characterData: true });
  select.addEventListener('change', refresh);

  function pick(it) {
    button.focus();
    if (it.value === select.value) return;
    select.value = it.value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const open = () => menu.show([...select.options].map((o) => ({ value: o.value, label: o.textContent, desc: o.dataset.desc || '' })), select.value, pick);
  function pickCurrent() {
    const it = menu.current;
    menu.close();
    if (it) pick(it);
  }

  const openKeys = { ArrowDown: open, ArrowUp: open, Enter: open, ' ': open };
  const menuKeys = {
    ArrowDown: () => menu.move(1), ArrowUp: () => menu.move(-1), Home: () => menu.setActive(0), End: () => menu.setActive(menu.count - 1),
    Enter: pickCurrent, ' ': pickCurrent, Escape: menu.close
  };
  button.addEventListener('click', () => (menu.isOpen ? menu.close() : open()));
  button.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { menu.close(); return; }
    const act = (menu.isOpen ? menuKeys : openKeys)[e.key];
    if (!act) return;
    e.preventDefault();
    act();
  });
  refresh();
}

/**
 * Ô nhập tự do kèm danh sách gợi ý lọc theo chữ đang gõ (thay <datalist>).
 * getItems(): các mục. emptyText: chưa có mục nào; noneText: có mục nhưng không khớp chữ đang gõ
 * Trả { open(tất cả?) }
 */
export function combobox(input, { getItems, emptyText, noneText = 'Không có model nào khớp' }) {
  const root = input.closest('.tf');
  root.classList.add('dd', 'dd-combo');
  input.removeAttribute('list');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  const toggle = h('button', { type: 'button', class: 'ibtn dd-toggle', tabindex: '-1', title: 'Hiện danh sách', 'aria-label': 'Hiện danh sách' }, chevron());
  root.append(toggle);
  const menu = createMenu(root, input);

  let picking = false; // pick() bắn sự kiện input — không để menu mở lại ngay sau khi chọn
  function pick(it) {
    picking = true;
    input.value = it.value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    input.focus();
    picking = false;
  }
  function open(all) {
    const list = getItems();
    const q = all ? '' : input.value.trim().toLowerCase();
    const shown = q ? list.filter((it) => it.value.toLowerCase().includes(q) || (it.label || '').toLowerCase().includes(q)) : list;
    if (!all && !shown.length) { menu.close(); return; }
    menu.show(shown, input.value.trim(), pick, list.length ? noneText : emptyText);
  }

  input.addEventListener('input', () => { if (!picking && document.activeElement === input) open(false); });
  toggle.addEventListener('mousedown', (e) => e.preventDefault());
  toggle.addEventListener('click', () => {
    if (menu.isOpen) { menu.close(); return; }
    input.focus();
    open(true);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (menu.isOpen) menu.move(e.key === 'ArrowDown' ? 1 : -1);
      else open(true);
    } else if (e.key === 'Tab') menu.close();
    else if (menu.isOpen && (e.key === 'Escape' || (e.key === 'Enter' && menu.current))) {
      e.preventDefault();
      e.stopImmediatePropagation(); // Enter để chọn, không kích hoạt nút lưu
      const it = menu.current;
      menu.close();
      if (e.key === 'Enter') pick(it);
    }
  });
  return { open };
}

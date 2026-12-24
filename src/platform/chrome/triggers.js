/* Menu chuột phải và phím tắt. Cả hai dẫn tới cùng một hành động (tên hành động -> hàm nhận tab) */

import { activeTab } from './tabs.js';

const MENUS = [
  { id: 'vl-save', action: 'save', title: 'Lưu "%s" vào Vocab Lock', contexts: ['selection'] },
  { id: 'vl-translate', action: 'translate', title: 'Dịch "%s" bằng AI (Vocab Lock)', contexts: ['selection'] },
  { id: 'vl-ocr', action: 'ocr', title: 'Dịch vùng trên màn hình bằng AI (Vocab Lock)', contexts: ['page', 'image', 'selection', 'link'] },
  { id: 'vl-page', action: 'page', title: 'Dịch nội dung chính trang này (AI)', contexts: ['page'] }
];

// Tên phím tắt khai báo trong manifest.json
const SHORTCUTS = { 'save-selection': 'save', 'translate-selection': 'translate', 'quick-meaning': 'quick', 'ocr-region': 'ocr', 'translate-page': 'page' };

export function createMenus() {
  chrome.contextMenus.removeAll(() => {
    for (const { id, title, contexts } of MENUS) chrome.contextMenus.create({ id, title, contexts });
  });
}

/** actions[tên](tab, chữ đang bôi đen hoặc null) */
export function onTrigger(actions) {
  chrome.contextMenus.onClicked.addListener((info, tab) => {
    const menu = MENUS.find((m) => m.id === info.menuItemId);
    if (menu && tab && tab.id >= 0) actions[menu.action](tab, info.selectionText || null);
  });
  chrome.commands.onCommand.addListener(async (name, tab) => {
    const action = SHORTCUTS[name];
    if (!action) return;
    if (!tab) tab = await activeTab();
    if (tab && tab.id >= 0) actions[action](tab, null);
  });
}

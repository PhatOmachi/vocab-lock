/* Những việc của riêng trình duyệt mà popup và trang Quản lý cần */

export const chromeBrowser = {
  openOptions: () => chrome.runtime.openOptionsPage(),

  /** Phím tắt đang gán: [{ name, description, shortcut }] */
  async shortcuts() {
    try { return await chrome.commands.getAll(); } catch (e) { return []; }
  },
  openShortcutSettings() {
    chrome.tabs.create({ url: `${navigator.userAgent.includes('Edg/') ? 'edge' : 'chrome'}://extensions/shortcuts` });
  },

  /** Phông chữ có trên máy: [{ value, label }] */
  fonts: () => new Promise((resolve) => {
    try {
      chrome.fontSettings.getFontList((list) => resolve((list || []).map((f) => ({ value: f.fontId, label: f.displayName || f.fontId }))));
    } catch (e) { resolve([]); }
  }),

  /** Chữ đang bôi đen ở trang web người dùng đang xem; '' nếu không đọc được */
  async selectedText() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || !/^https?:/.test(tab.url || '')) return '';
      const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => String(window.getSelection() || '').trim() });
      return (r && r.result) || '';
    } catch (e) { return ''; } // trang không cho chạy script
  }
};

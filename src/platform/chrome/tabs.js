/* Đưa giao diện vào các tab và gửi lệnh tới đó */

const CONTENT = ['dist/content.js'];
const PAGE_TRANSLATE = ['dist/page-translate.js'];

const inject = (tabId, files) => chrome.scripting.executeScript({ target: { tabId }, files });

/** Gắn giao diện vào các tab đã mở sẵn lúc cài / cập nhật extension */
export async function injectIntoOpenTabs() {
  try {
    const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });
    for (const t of tabs) inject(t.id, CONTENT).catch(() => {});
  } catch (e) { /* bỏ qua */ }
}

export async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab && tab.id >= 0 ? tab : null;
}

/** Gửi tin nhắn tới tab; tab chưa có giao diện thì chèn rồi thử lại. Trả false nếu trang không cho chạy script */
export async function sendToTab(tabId, msg) {
  try {
    await chrome.tabs.sendMessage(tabId, msg);
    return true;
  } catch (e) { /* tab chưa có giao diện */ }
  try {
    await inject(tabId, CONTENT);
    await chrome.tabs.sendMessage(tabId, msg);
    return true;
  } catch (e) {
    return false;
  }
}

/** Bật / tắt dịch trang; bộ dịch trang chỉ nạp vào tab khi cần */
export async function togglePageTranslate(tabId) {
  try {
    const [{ result: has } = {}] = await chrome.scripting.executeScript({ target: { tabId }, func: () => !!window.__vlPT });
    if (!has) await inject(tabId, PAGE_TRANSLATE);
    await chrome.tabs.sendMessage(tabId, { type: 'ptToggle' });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: 'Không dịch được trang này (trang hệ thống, Web Store hoặc PDF).' };
  }
}

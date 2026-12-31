/** chrome.storage theo cổng `storage` của lõi. area: 'local' (lâu dài) hoặc 'session' (tới khi đóng trình duyệt) */
export function chromeStorage(area = 'local') {
  const store = () => chrome.storage[area];
  return {
    get: async (keys) => store().get(keys),
    set: async (patch) => store().set(patch),
    remove: async (keys) => store().remove(keys),
    /** fn({ khoá: { oldValue, newValue } }) mỗi khi dữ liệu đổi. Trả hàm thôi nghe */
    watch(fn) {
      const listen = (changes, from) => { if (from === area) fn(changes); };
      chrome.storage.onChanged.addListener(listen);
      return () => { try { chrome.storage.onChanged.removeListener(listen); } catch (e) { /* extension vừa cập nhật */ } };
    }
  };
}

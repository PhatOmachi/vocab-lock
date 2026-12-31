/** Gắn CSS vào trang và từng shadow root có chữ dịch; chỉ thêm, không đè stylesheet của trang */
export function createPageStyle(css) {
  const roots = new Set(), tags = [];
  let sheet = null;
  try {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
  } catch (e) { sheet = null; } // dùng <style>

  return {
    adopt(root) {
      if (!root || roots.has(root)) return;
      roots.add(root);
      try {
        if (!sheet) throw new Error('no sheet');
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      } catch (e) {
        const tag = document.createElement('style');
        tag.textContent = css;
        (root.head || root.documentElement || root).appendChild(tag);
        tags.push(tag);
      }
    },
    clear() {
      for (const root of roots) if (root.adoptedStyleSheets) root.adoptedStyleSheets = [...root.adoptedStyleSheets].filter((x) => x !== sheet);
      for (const tag of tags.splice(0)) tag.remove();
      roots.clear();
    }
  };
}

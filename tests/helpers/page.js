const { JSDOM } = require('jsdom');
const { load } = require('./sources');

// Các hàm này không chạm DOM khi nạp nên chạy trong realm của Node (mảng tạo ra so sánh được bằng deepStrictEqual)
const page = load('pageDom');

/** Trang jsdom kèm các hàm tìm nội dung */
exports.load = (html = '<!doctype html><body></body>', url = 'https://example.com/') => {
  const dom = new JSDOM(html, { url, runScripts: 'outside-only', pretendToBeVisual: true });
  dom.window.VLPT = page;
  dom.window.VLPT_RULES = page.SITE_RULES;
  return dom.window; // window.VLPT, window.VLPT_RULES, window.document
};

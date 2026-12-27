/* Nhận ra trang YouTube: trang xem hay Shorts, trình phát nào, chỗ đặt nút */
import assert from 'node:assert';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import * as page from '../src/features/youtube/page.js';
import { createPlayerButton } from '../src/features/youtube/player-button.js';

// Trang thật giữ cả hai trình phát trong cây, cái không dùng thì ẩn
const dom = new JSDOM(`<div id="movie_player"><video id="a"></video><div class="ytp-chrome-bottom"></div><div class="ytp-right-controls"><button class="ytp-subtitles-button" aria-pressed="true"></button></div></div>
  <div id="shorts-player"><video id="b"></video></div><ytd-shorts-player-controls><div id="right-controls"><b></b></div></ytd-shorts-player-controls><yt-reel-metapanel-view-model></yt-reel-metapanel-view-model>
  <reel-action-bar-view-model class="old"><i></i></reel-action-bar-view-model><reel-action-bar-view-model class="now"><like-button-view-model></like-button-view-model></reel-action-bar-view-model>`, { url: 'https://www.youtube.com/watch?v=abcdefghijk' });
const { document } = dom.window;
Object.assign(globalThis, { document, location: dom.window.location });
Object.defineProperty(document.querySelector('.now'), 'offsetWidth', { value: 48 });
const box = (sel, top, bottom) => { document.querySelector(sel).getBoundingClientRect = () => ({ top, bottom, height: bottom - top }); };
box('#shorts-player', 64, 868);
box('yt-reel-metapanel-view-model', 752, 852);
const go = (path) => dom.reconfigure({ url: 'https://www.youtube.com' + path });
const button = createPlayerButton({ label: 'x', onClick() {} });

test('trang xem', () => {
  go('/watch?v=abcdefghijk&t=5');
  assert.deepStrictEqual([page.isShorts(), page.videoId(), page.player().id, page.videoEl().id, page.cc.on, page.coveredBottom()], [false, 'abcdefghijk', 'movie_player', 'a', true, 48]);
});
test('Shorts: không nhầm sang trình phát ẩn và nút CC của trang xem', () => {
  go('/shorts/BF2k_fKuC-M?hl=vi');
  assert.deepStrictEqual([page.isShorts(), page.videoId(), page.player().id, page.videoEl().id], [true, 'BF2k_fKuC-M', 'shorts-player', 'b']);
  assert.deepStrictEqual([page.cc.el, page.cc.on, page.cc.off], [null, false, false]);
  assert.strictEqual(page.coveredBottom(), 116);
});
test('mở hết phần mô tả: phụ đề không bị đẩy quá giữa hình', () => {
  go('/shorts/BF2k_fKuCVM');
  box('yt-reel-metapanel-view-model', 200, 852);
  assert.strictEqual(page.coveredBottom(), 402);
  box('yt-reel-metapanel-view-model', 752, 852);
});
test('trang khác', () => {
  for (const p of ['/', '/shorts/', '/shorts', '/@kenh/shorts', '/results?v=abcdefghijk']) { go(p); assert.strictEqual(page.videoId(), '', p); }
});
test('cửa sổ thấp, trên nút Thích hết chỗ: nút lên góc hình, rộng lại thì về cột', () => {
  go('/shorts/BF2k_fKuCVM');
  const kinds = [];
  for (const top of [150, 82, 150]) {
    box('like-button-view-model', top, top + 78);
    const slot = page.controlSlot();
    assert.ok(!button.isIn(slot));
    button.put(slot);
    assert.ok(button.isIn(page.controlSlot()));
    kinds.push([slot.kind, document.querySelectorAll('.vl-dub-btn').length, document.querySelectorAll('.vl-dub-column').length]);
  }
  assert.deepStrictEqual(kinds, [['column', 1, 1], ['corner', 1, 0], ['column', 1, 1]]);
  button.el.remove();
});
test('một nút, chuyển qua lại giữa hai loại trang', () => {
  go('/shorts/BF2k_fKuCVM');
  let slot = page.controlSlot();
  assert.ok(slot.kind === 'column' && slot.bar.className === 'now' && !button.isIn(slot));
  button.put(slot);
  assert.ok(button.isIn(page.controlSlot()));
  assert.strictEqual(document.querySelector('.now').firstChild.contains(button.el), true, 'nằm trên nút Thích');
  go('/watch?v=abcdefghijk');
  slot = page.controlSlot();
  assert.ok(!button.isIn(slot));
  button.put(slot);
  assert.ok(button.isIn(slot) && button.el.nextSibling === page.cc.el && button.el.classList.contains('ytp-button'));
  assert.strictEqual(document.querySelectorAll('.vl-dub-column').length, 0, 'không để lại vỏ trống ở cột Shorts');
  go('/shorts/BF2k_fKuCVM');
  assert.ok(!button.isIn(page.controlSlot()));
});

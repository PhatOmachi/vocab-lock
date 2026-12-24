/* Script chạy trên mọi trang web: màn hình khóa, lưu từ, dịch chữ bôi đen, dịch vùng màn hình */

import { createLockScreen } from '../features/lock/lock-screen.js';
import { guardPage } from '../features/lock/guard.js';
import lockCss from '../features/lock/lock.css';
import { createOcr } from '../features/ocr/ocr.js';
import ocrCss from '../features/ocr/ocr.css';
import { createSaveBox } from '../features/save-word/save-box.js';
import { createBubble } from '../features/translate/bubble.js';
import { createQuickButton } from '../features/translate/quick-button.js';
import { selectedSource, selectionContext } from '../features/translate/selection.js';
import translateCss from '../features/translate/translate.css';
import { listenTriggers } from '../features/translate/triggers.js';
import { createChromeClient } from '../platform/chrome/client.js';
import { whenRoot } from '../ui/dom.js';
import { onRetire, retireOld } from '../ui/instance.js';
import { createSession } from '../ui/session.js';
import { createShadowHost } from '../ui/shadow-host.js';
import { createSpeak } from '../ui/speech.js';
import { createStage } from '../ui/stage.js';
import tokensCss from '../ui/tokens.css';
import widgetsCss from '../ui/widgets.css';

const WATCHED = ['pendingQuiz', 'words', 'settings', 'aiCaps'];

function start() {
  const client = createChromeClient();
  retireOld(client.id);

  const { send } = client;
  const session = createSession(client);
  const stage = createStage();
  const host = createShadowHost({ css: tokensCss + widgetsCss + lockCss + translateCss + ocrCss, onTop: () => stage.locked });
  const ctx = { client, send, session, stage, host, speak: createSpeak(send) };

  const lock = createLockScreen(ctx);
  const saveBox = createSaveBox(ctx);
  const save = (en, opts) => saveBox.open(en, opts);
  const bubble = createBubble(ctx, { save });
  const quickButton = createQuickButton(ctx, (d) => bubble.open(d.text, d));
  const ocr = createOcr(ctx, { save });

  /** Hộp dịch nhanh cho phần khác trên trang (thuyết minh YouTube chạy trong script riêng, cùng cửa sổ) */
  const page = window.VLUI = {
    quick: (text, context, rect) => bubble.open(text, { quick: true, context, rect }),
    /** Chỉ đóng hộp dịch nhanh, không đụng hộp Chi tiết / Lưu từ đang mở */
    close() { if (bubble.isQuick) bubble.close(); },
    /** '' = không mở gì; 'quick' = hộp dịch nhanh; 'more' = người dùng đang xem Chi tiết, lưu từ hoặc dịch vùng */
    get mode() { return saveBox.isOpen || ocr.isOpen || ocr.picker.isOpen || (bubble.isOpen && !bubble.isQuick) ? 'more' : bubble.isOpen ? 'quick' : ''; },
    get host() { return host.el; },
    /** Phụ đề đang hiện: Alt + W mà trang không có chữ nào bôi đen thì gọi hàm này để dịch dòng phụ đề */
    caption: null
  };

  const COMMANDS = {
    openSaveBox({ text }) {
      const en = text || String(window.getSelection() || '').trim();
      saveBox.open(en, { context: selectionContext(en) });
    },
    openTranslate({ text, quick }) {
      if (quick && !text && page.caption && !String(window.getSelection() || '').trim()) page.caption();
      else bubble.open(selectedSource() || text, { quick: !!quick });
    },
    startOcr: ocr.start
  };

  /** Hiện / ẩn màn hình khóa theo câu hỏi đang chờ */
  let syncTimer = null;
  async function sync() {
    const { pendingQuiz, words } = await session.refresh();
    if (!pendingQuiz) return lock.hide();
    const word = words.find((w) => w.id === pendingQuiz.wordId);
    if (!word) {
      lock.hide();
      send({ type: 'quizSkip' });
    } else if (!lock.isDone(word.id)) lock.show(pendingQuiz, word);
  }
  const syncSoon = () => { clearTimeout(syncTimer); syncTimer = setTimeout(() => sync().catch(() => {}), 40); };

  function onKeyDown(e) {
    if (e.key !== 'Escape') return;
    const open = [ocr.picker, ocr, bubble].find((p) => p.isOpen);
    if (open) open.close();
    // Không có gì của mình để đóng -> nhường Esc cho tính năng dịch trang
    else if (!quickButton.isOpen) document.dispatchEvent(new CustomEvent('vl-pt-esc-' + client.id));
    quickButton.close();
  }
  function onMouseDown(e) {
    if (host.hasEvent(e)) return;
    if (e.target && e.target.localName === 'vl-cap') return; // từ trong phụ đề thuyết minh: phần YouTube tự lo
    quickButton.close();
    bubble.close();
  }
  function onScroll() {
    quickButton.close();
    ocr.follow();
  }
  /** Vào / thoát toàn màn hình: mọi thứ đổi chỗ, bong bóng cũ không còn đúng vị trí */
  function onFullscreen() {
    quickButton.close();
    bubble.close();
    if (host.el && host.el.isConnected) host.mount();
  }

  const off = [
    guardPage({ isLocked: () => stage.locked, isOurs: (e) => host.el && e.composedPath().includes(host.el), onEscape: lock.focus }),
    listenTriggers({ ...ctx, saveBox }, { translate: (d) => bubble.open(d.text, d), offer: quickButton.open }),
    client.storage.watch((changes) => { if (WATCHED.some((k) => changes[k])) syncSoon(); }),
    client.onMessage((m) => { if (!Object.hasOwn(COMMANDS, m.type)) return false; COMMANDS[m.type](m); return true; })
  ];
  const listen = (target, type, fn, capture) => {
    target.addEventListener(type, fn, capture);
    off.push(() => target.removeEventListener(type, fn, capture));
  };
  listen(document, 'mousedown', onMouseDown, true);
  listen(document, 'keydown', onKeyDown, true);
  listen(window, 'scroll', onScroll, true);
  listen(document, 'fullscreenchange', onFullscreen);

  let alive = true;
  function teardown() {
    if (!alive) return;
    alive = false;
    clearTimeout(syncTimer);
    stage.clear();
    lock.hide();
    for (const stop of off) stop();
    host.remove();
  }
  off.push(client.onLost(teardown), onRetire(client.id, teardown));

  whenRoot(() => {
    sync().catch(() => {});
    // Trang dựng lại cả <html> (document.open, SPA) thì gắn lại giao diện đang mở
    const watch = new MutationObserver(() => { if (stage.busy && host.el && !host.el.isConnected) host.mount(); });
    watch.observe(document.documentElement, { childList: true });
    off.push(() => watch.disconnect());
  });
}

if (window.top === window) start();

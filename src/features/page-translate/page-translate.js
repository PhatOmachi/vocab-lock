/* Dịch cả trang: tìm nội dung chính, dịch dần phần sắp đọc tới, chèn bản dịch cạnh chữ gốc */

import { normSettings } from '../../core/settings/defaults.js';
import { createArticle, settled } from './article.js';
import { collectBlocks } from './blocks.js';
import { createInspector } from './inspector.js';
import { detectMain } from './main-content.js';
import { createPageRules } from './page-rules.js';
import { createPageStyle } from './page-style.js';
import { listenPeek } from './peek.js';
import { createRenderer } from './render.js';
import { openRootPicker } from './root-picker.js';
import { stableSelector } from './selector.js';
import { createToolbar } from './toolbar.js';
import { createTranslateQueue } from './translate-queue.js';
import { createWatcher } from './watcher.js';

const ASK_PICK = 'Chọn vùng nội dung chính trên trang.';

/** pageCss: CSS của bản dịch chèn vào trang */
export function createPageTranslate({ client, host, pageCss }) {
  const rules = createPageRules(client.storage);
  const style = createPageStyle(pageCss);
  let on = false, starting = false, locked = false, mode = 'a', maxBlocks = 300;
  let toolbar = null, picker = null, run = null;

  /* ----- Một lượt dịch trên một vùng nội dung ----- */
  function begin(area, { picked = false } = {}) {
    const { root, rule, kind } = area;
    const article = createArticle({ rule, maxBlocks });
    const inspector = createInspector({ host, send: client.send, article });
    const renderer = createRenderer({ style, getMode: () => mode, onRender: (tr, b, inLink) => inspector.attach(tr, inLink) });
    const queue = createTranslateQueue({
      stream: client.stream,
      title: () => document.title,
      onStatus: (text, opts) => { toolbar.status(text, opts); refresh(); },
      onChange(changed) {
        for (const b of article.all()) {
          // Khối vừa đổi, và khối dịch xong lúc phần tử đang tạm rời trang
          if (changed.has(b) ? b.sentences.some(settled) : b.pending && b.sentences.every(settled)) renderer.render(b);
        }
        refresh();
      }
    });
    const watcher = createWatcher({
      article, renderer, maxBlocks,
      grow: !!(rule && rule.dynamic) || kind === 'thread',
      onVisible: (b) => queue.add(b.sentences),
      onChange: refresh,
      onLeave: remove
    });
    const stopPeek = listenPeek({ article, getMode: () => mode });

    run = {
      area, picked, article, inspector, renderer, queue,
      end() {
        queue.stop();
        watcher.stop();
        stopPeek();
        inspector.destroy();
        for (const b of article.all()) renderer.restore(b);
        style.clear();
      }
    };
    queue.block(locked);
    for (const el of collectBlocks(root, rule, maxBlocks) || []) {
      const b = article.add(el);
      if (b) watcher.track(b);
    }
    toolbar.status(article.size ? '' : 'Không tìm thấy nội dung phù hợp để dịch.');
    refresh();
  }

  function end() {
    if (run) run.end();
    run = null;
  }

  function refresh() {
    const blocks = run ? run.article.all() : [];
    toolbar.update({
      mode, held: !!run && run.queue.held, picked: !!run && run.picked,
      done: blocks.filter((b) => !b.pending && b.tr).length, total: blocks.length
    });
  }

  /* ----- Chọn vùng nội dung ----- */
  /** back: vùng đang dịch, để quay lại khi huỷ */
  function pick(area, back) {
    toolbar.status(ASK_PICK);
    refresh();
    picker = openRootPicker(host, {
      onPick(root) { picker = null; begin({ ...area, root }, { picked: true }); },
      onCancel() {
        picker = null;
        if (back && back.root.isConnected) begin(back);
        else remove();
      }
    });
  }

  /* ----- Các nút trên thanh công cụ ----- */
  const actions = {
    mode(m) {
      if (m === mode) return;
      mode = m;
      client.send({ type: 'patchSettings', patch: { pageTrMode: m } });
      if (run) for (const b of run.article.all()) run.renderer.showMode(b, m);
      refresh();
    },
    hold() {
      if (!run) return;
      if (run.queue.held) run.queue.resume();
      else run.queue.pause();
      refresh();
    },
    remove,
    pick() {
      if (!run) return;
      const { area } = run;
      end();
      pick(area, area);
    },
    async remember() {
      const selector = run && stableSelector(run.area.root);
      if (!selector) { toolbar.status('Trang này không có cấu trúc ổn định để nhớ.'); return; }
      try {
        await rules.remember(selector);
        toolbar.status('Đã nhớ vùng nội dung cho trang này.');
      } catch (e) {
        toolbar.status('Không lưu được. Thử lại sau.');
      }
    },
    settings: () => client.send({ type: 'openOptions', page: 'ai' })
  };

  /* ----- Bật / tắt ----- */
  async function start() {
    if (starting) return;
    starting = true;
    try {
      const [{ settings, pendingQuiz }, rule] = await Promise.all([client.storage.get(['settings', 'pendingQuiz']), rules.find()]);
      ({ pageTrMode: mode, pageTrMaxBlocks: maxBlocks } = normSettings(settings));
      on = true;
      toolbar = createToolbar(actions);
      host.show(toolbar.el);
      lock(!!pendingQuiz);
      const main = detectMain(document, rule) || {};
      const area = { root: main.root || document.body, rule, kind: main.mode || 'article' };
      if (main.root && !main.weak) begin(area);
      else pick(area, null);
    } finally {
      starting = false;
    }
  }

  function remove() {
    if (!on) return;
    on = false;
    if (picker) picker.close();
    picker = null;
    end();
    toolbar.el.remove();
    host.remove();
  }

  /** Đang hỏi bài: giấu thanh công cụ và ngừng gửi */
  function lock(yes) {
    locked = yes;
    host.setVisible(!yes);
    if (run) run.queue.block(yes);
  }

  return {
    toggle: () => (on ? remove() : start()),
    remove,
    lock: (yes) => { if (on) lock(yes); },
    /** Mỗi lần Esc chỉ làm một bước: huỷ chọn vùng, đóng hộp soi câu, rồi dừng dịch */
    escape() {
      if (picker) picker.cancel();
      else if (run && run.inspector.isOpen) run.inspector.close();
      else if (run && !run.queue.held) actions.hold();
    }
  };
}

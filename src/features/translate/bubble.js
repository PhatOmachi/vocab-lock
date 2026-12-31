/* Bong bóng dịch: tìm trong danh sách đã lưu, rồi nhờ AI / dịch máy, hiện dần kết quả */

import { clean, cleanLayout, wordKey } from '../../core/util/text.js';
import { h } from '../../ui/dom.js';
import { createPlacer } from '../../ui/place.js';
import { makeResizable, setSize } from '../../ui/resize.js';
import { closeBtn, message } from '../../ui/widgets.js';
import { bigText, isLong, showError, showNoModel, showQuick, showSaved, showSentence, showStreaming, showWord } from './results.js';
import { selectedText, selectionContext, selectionRect } from './selection.js';

const SAVED_MAX = 120; // dài hơn thì chắc chắn không phải một từ đã lưu

const SIZE_KEY = 'bubbleSize'; // { long: { w, h }, short: { w, h } }: cỡ người dùng đã kéo, chữ dài và chữ ngắn nhớ riêng

/** save(từ, { context, pre }): mở hộp lưu từ */
export function createBubble(ctx, { save }) {
  const { client, send, session, host, stage } = ctx;
  let bubble = null;

  function close() {
    if (!bubble) return;
    const b = bubble;
    bubble = null;
    b.placer.stop();
    if (b.stream) b.stream.cancel();
    b.card.remove();
  }

  const loadSizes = () => client.storage.get(SIZE_KEY).then((d) => d[SIZE_KEY] || {}, () => ({}));
  async function saveSize(kind, size) {
    const sizes = await loadSizes();
    await client.storage.set({ [SIZE_KEY]: { ...sizes, [kind]: { ...sizes[kind], ...size } } }).catch(() => {});
  }

  /**
   * text rỗng: lấy chữ đang bôi đen. opts:
   * quick (chỉ nghĩa), deep (AI suy nghĩ kỹ), forceAi (bỏ qua bản đã lưu), prev (bản dịch cũ để đọc trong lúc chờ), context, rect
   */
  async function open(text, opts = {}) {
    if (!stage.claim()) return;
    text = cleanLayout(text || selectedText(), 1000);
    if (!text) return;
    const { quick = false, deep = false, rect = selectionRect() } = opts;
    const context = typeof opts.context === 'string' ? clean(opts.context, 400) : selectionContext(text);

    const body = h('div', { class: 'pbody' }), foot = h('div', { class: 'pfoot' });
    const kind = isLong(text) ? 'long' : 'short';
    const card = h('div', { class: `tpop ${kind}${quick ? ' quick' : ''}`, role: 'dialog', 'aria-label': 'Dịch nhanh bằng AI' },
      h('div', { class: 'phead' }, h('h2', { class: 'ptitle' }, text), closeBtn(close)), body, foot);
    const placer = createPlacer(card, rect);
    const b = bubble = {
      text, context, quick, deep, card, body, foot, placer, stream: null,
      actions: {
        save(en, pre, from = context) { close(); save(en, { context: from, pre }); },
        again: (more) => open(text, { context, rect, ...more }),
        openAiSettings() { send({ type: 'openOptions', page: 'ai' }); close(); },
        resized: placer.now
      }
    };
    const stale = () => bubble !== b;
    makeResizable(card, { onStart: placer.hold, onEnd: (size) => saveSize(kind, size) });
    const show = (view, ...args) => { view(ctx, b, ...args); placer.now(); };
    host.show(card);
    placer.now();
    loadSizes().then((sizes) => { if (!stale() && sizes[kind]) { setSize(card, sizes[kind]); placer.now(); } });

    if (!opts.forceAi && !deep && text.length <= SAVED_MAX) {
      const saved = await client.getState().then((d) => d.words.find((w) => wordKey(w.en) === wordKey(text)), () => null);
      if (stale()) return;
      if (saved && saved.vi) return show(showSaved, saved);
    }

    // Dịch nhanh: dịch máy hoặc AI tùy cài đặt, lõi tự chọn; không bắt buộc có mô hình AI
    if (quick) {
      body.append(message('info', 'Đang dịch…', { loading: true }));
      placer.now();
      const update = showQuick(ctx, b);
      b.stream = client.stream({ type: 'aiQuickMeaning', text, context }, (part) => {
        if (!stale() && part.r) { update(part.r, { waiting: true }); placer.now(); }
      });
      const r = await b.stream;
      if (stale()) return;
      if (!r || !r.ok) return show(showError, r);
      update(r);
      return placer.now();
    }

    const hasAi = await session.hasAi();
    if (stale()) return;
    if (!hasAi) return show(showNoModel);

    if (deep && opts.prev) body.append(bigText(opts.prev));
    body.append(message('ai', deep ? `${session.aiName} đang dịch kỹ, lâu hơn bình thường một chút…` : `${session.aiName} đang dịch…`, { loading: true }));
    placer.now();
    const update = showStreaming(b);
    b.stream = client.stream({ type: 'aiTranslate', text, context, deep }, (part) => {
      if (stale() || !part.text || (part.field !== 'translation' && part.field !== 'vi')) return;
      update(String(part.text));
      placer.soon();
    });
    const r = await b.stream;
    if (stale()) return;
    if (!r || !r.ok) return show(showError, r);
    show(r.mode === 'sentence' ? showSentence : showWord, r);
  }

  return stage.add({ open, close, get isOpen() { return !!bubble; }, get isQuick() { return !!bubble && bubble.quick; } });
}

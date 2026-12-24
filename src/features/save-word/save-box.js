/* Hộp lưu từ nhanh */

import { EXTRA_FIELDS } from '../../core/words/word.js';
import { clean, wordKey } from '../../core/util/text.js';
import { h } from '../../ui/dom.js';
import { MACHINE_NAMES } from '../../ui/machine-names.js';
import { pronRow } from '../../ui/speech.js';
import { autoGrow, btn, closeBtn, field, fillAiPanel, setMsg, submitOnCtrlEnter } from '../../ui/widgets.js';

const pickExtras = (from) => Object.fromEntries(EXTRA_FIELDS.filter((f) => from && from[f]).map((f) => [f, from[f]]));

export function createSaveBox(ctx) {
  const { send, session, host, stage } = ctx;
  let box = null;

  function close() {
    if (box) box.remove();
    box = null;
  }

  /**
   * text: từ cần lưu. context: câu chứa từ (gửi cho AI để dịch đúng ngữ cảnh).
   * pre: dữ liệu điền sẵn { vi, extras, source, aiFill } từ bong bóng dịch / OCR
   */
  async function open(text, { context = '', pre = null } = {}) {
    if (!stage.claim()) return;
    text = clean(text, 120);
    context = clean(context, 400);
    const { words } = await session.refresh();
    if (!stage.claim()) return;
    const existing = text ? words.find((w) => wordKey(w.en) === wordKey(text)) : null;

    const en = h('input', { type: 'text', placeholder: 'vd: ubiquitous', value: text, autocomplete: 'off', spellcheck: 'false' });
    const vi = h('input', { type: 'text', placeholder: 'vd: phổ biến, có mặt khắp nơi', autocomplete: 'off' });
    const note = h('textarea', { rows: '2', placeholder: 'Ghi chú riêng của bạn (Enter để xuống dòng)' });
    const msg = h('div', { class: 'imsg', 'aria-live': 'polite' });
    const aiPanel = h('div', { class: 'aipanel', hidden: true });
    let extras = { ...pickExtras(existing), ...pickExtras(pre && pre.extras) };
    let viFromAi = false; // nghĩa do máy điền thì lần sau được thay; người dùng gõ thì giữ

    if (existing) {
      vi.value = existing.vi;
      note.value = existing.note || '';
      setMsg(msg, 'info', existing.learned
        ? 'Từ này bạn đã thuộc — lưu lại sẽ đưa nó về danh sách đang học.'
        : 'Từ này đã có — sửa nghĩa nếu muốn cập nhật.');
    } else if (pre && pre.vi) {
      vi.value = clean(pre.vi, 300);
      viFromAi = true;
      setMsg(msg, 'ai', `Đã điền nghĩa từ ${MACHINE_NAMES[pre.source] || session.aiName} — kiểm tra lại rồi bấm Lưu.`);
    }
    const pron = pronRow(ctx, () => en.value, { readingText: extras.reading });
    if (pre) pron.setAi({ ipa: extras.ipaAI, reading: extras.reading });
    fillAiPanel(aiPanel, extras);

    async function suggest() {
      if (!en.value.trim()) { setMsg(msg, 'error', 'Nhập từ tiếng Anh trước đã.'); en.focus(); return; }
      aiBtn.disabled = true;
      setMsg(msg, 'ai', `${session.aiName} đang tra từ…`, { loading: true });
      const r = await send({ type: 'aiFill', en: en.value, context });
      if (box !== form) return;
      aiBtn.disabled = false;
      if (!r || !r.ok) return setMsg(msg, 'error', (r && r.error) || `Không gọi được ${session.aiName}.`);
      if (!vi.value.trim() || viFromAi) { vi.value = r.vi; viFromAi = true; }
      extras = { ...extras, pos: r.pos, ipaAI: r.ipaAI, reading: r.reading, example: r.example, exampleVi: r.exampleVi };
      fillAiPanel(aiPanel, extras);
      pron.setAi({ ipa: r.ipaAI, reading: r.reading });
      setMsg(msg, 'ai', `Đã điền gợi ý từ ${session.aiName} — kiểm tra lại rồi bấm Lưu.`);
      vi.focus();
    }

    async function save(e) {
      e.preventDefault();
      if (!en.value.trim() || !vi.value.trim()) {
        setMsg(msg, 'error', 'Nhập cả từ tiếng Anh và nghĩa tiếng Việt nhé.');
        (en.value.trim() ? vi : en).focus();
        return;
      }
      const r = await send({ type: 'addWord', en: en.value, vi: vi.value, note: note.value, ...extras, context });
      if (!r || !r.ok) return setMsg(msg, 'error', (r && r.error) || 'Không lưu được, thử lại nhé.');
      setMsg(msg, 'success', r.status === 'updated' ? 'Đã cập nhật.' : 'Đã lưu vào danh sách học.');
      setTimeout(() => { if (box === form) close(); }, 900);
    }

    vi.addEventListener('input', () => { viFromAi = false; });
    let pronTimer = null;
    en.addEventListener('input', () => {
      extras = {};
      fillAiPanel(aiPanel, extras);
      clearTimeout(pronTimer);
      pronTimer = setTimeout(pron.refresh, 500);
    });

    const aiBtn = session.caps.llm ? btn('Gợi ý bằng AI', { kind: 'discovery', icon: 'sparkles', onclick: suggest }) : null;
    const form = h('form', { class: 'pop', role: 'dialog', 'aria-label': 'Lưu từ vào Vocab Lock', onsubmit: save },
      h('div', { class: 'phead' }, h('h2', { class: 'ptitle' }, existing ? 'Cập nhật từ' : 'Lưu từ mới'), closeBtn(close)),
      h('div', { class: 'pbody' },
        field('Từ tiếng Anh', en), pron.row,
        field('Nghĩa tiếng Việt', vi, { helper: 'Nhiều nghĩa thì cách nhau bằng dấu phẩy.' }),
        field('Ghi chú', note, { optional: true }),
        aiPanel, msg),
      h('div', { class: 'pfoot' }, h('span', { class: 'grow' }, aiBtn),
        btn('Hủy', { kind: 'subtle', onclick: close }), btn('Lưu', { kind: 'primary', type: 'submit' })));
    submitOnCtrlEnter(form);
    const grow = autoGrow(note, 160);
    box = host.show(form);
    grow();
    setTimeout(() => (text ? vi : en).focus(), 30);

    if (aiBtn && text && !existing && (pre ? pre.aiFill : session.settings.aiAutoFill)) suggest();
  }

  host.on('keydown', (e) => { if (box && e.key === 'Escape') close(); });
  return stage.add({ open, close, get isOpen() { return !!box; } });
}

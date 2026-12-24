/* Dòng sửa từ: chỉnh tay đủ các trường, giống những gì AI điền */

import { shownIpa } from '../../core/speech/pronunciation.js';
import { wordKey } from '../../core/util/text.js';
import { h } from '../../ui/dom.js';
import { autoGrow, btn, setMsg } from '../../ui/widgets.js';

const field = (label, input, cls = '', helper = '') => h('div', { class: `field ${cls}` },
  h('label', { class: 'flabel' }, label), h('div', { class: 'tf' }, input), helper ? h('div', { class: 'helper' }, helper) : null);

/** onClose(): thôi sửa hoặc đã lưu xong */
export function editorRow({ state, send, flag }, w, onClose) {
  const autoIpa = shownIpa({ ipaAI: w.ipaAI }, state.pronCache[wordKey(w.en)], state.settings.accent);
  const input = (value, placeholder, attrs) => h('input', { value: value || '', placeholder, ...attrs });
  const code = { spellcheck: 'false' };
  const f = {
    en: input(w.en, 'vd: cutover', code),
    vi: input(w.vi, 'Nhiều nghĩa cách nhau bằng dấu phẩy'),
    pos: input(w.pos, 'n, v, adj, adv…', code),
    ipaCustom: input(w.ipaCustom, autoIpa ? `${autoIpa} (tự động)` : '/ˈkʌtˌoʊvər/', code),
    reading: input(w.reading, 'vd: CẮT-âu-vơ'),
    example: input(w.example, 'Câu ví dụ tiếng Anh'),
    exampleVi: input(w.exampleVi, 'Dịch câu ví dụ'),
    note: h('textarea', { value: w.note || '', placeholder: 'Ghi chú (Enter để xuống dòng)', rows: '2' })
  };
  const msg = h('div', { class: 'imsg' });

  async function save() {
    const fields = Object.fromEntries(Object.entries(f).map(([k, el]) => [k, el.value]));
    const r = await send({ type: 'editWord', id: w.id, fields });
    if (r && r.ok) {
      flag('success', 'Đã lưu thay đổi');
      await state.reload();
      onClose();
    } else if (r && r.code === 'missing') flag('error', 'Thiếu thông tin', 'Cần nhập cả từ và nghĩa.');
    else if (r && r.code === 'dup') flag('error', 'Từ bị trùng', `“${fields.en.trim()}” đã có trong danh sách.`);
    else flag('error', 'Chưa lưu được', r && r.code === 'gone' ? 'Từ này vừa bị xóa ở nơi khác.' : 'Tải lại trang này rồi thử lại.');
  }

  /** Điền các ô đang trống bằng AI, ô đã có chữ thì giữ nguyên */
  async function suggest() {
    aiBtn.disabled = true;
    setMsg(msg, 'ai', `${state.caps.llmName} đang điền…`, { loading: true });
    const r = await send({ type: 'aiFill', en: f.en.value, context: w.context || '' });
    aiBtn.disabled = false;
    if (!r || !r.ok) { setMsg(msg, 'error', (r && r.error) || 'Không gọi được AI.'); return; }
    const empty = (k) => !f[k].value.trim();
    const put = (k, v) => { if (empty(k) && v) f[k].value = v; };
    put('vi', r.vi);
    put('pos', r.pos);
    put('reading', r.reading);
    if (empty('example') && r.example) { f.example.value = r.example; put('exampleVi', r.exampleVi); }
    if (!autoIpa) put('ipaCustom', r.ipaAI);
    setMsg(msg, 'ai', 'Đã điền các ô trống — kiểm tra lại rồi bấm Lưu.');
  }
  const aiBtn = state.caps.llm ? btn('Điền ô trống bằng AI', { kind: 'discovery', icon: 'sparkles', onclick: suggest }) : null;

  for (const el of Object.values(f)) {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (el !== f.note || e.ctrlKey || e.metaKey)) { e.preventDefault(); save(); }
      if (e.key === 'Escape') onClose();
    });
  }
  const grow = autoGrow(f.note, 200, 2);
  setTimeout(() => { grow(); f.vi.focus(); }, 0); // chờ dòng này vào trang

  return h('tr', { class: 'editing' },
    h('td', { colspan: '5' },
      h('div', { class: 'edit-grid' },
        field('Từ tiếng Anh', f.en, 'c2'),
        field('Nghĩa tiếng Việt', f.vi, 'c3'),
        field('Loại từ', f.pos, 'c1'),
        field('Phiên âm', f.ipaCustom, 'c2', 'Để trống = lấy từ từ điển'),
        field('Cách đọc', f.reading, 'c2'),
        h('div', { class: 'field c2' }),
        field('Câu ví dụ', f.example, 'c3'),
        field('Dịch câu ví dụ', f.exampleVi, 'c3'),
        field('Ghi chú', f.note, '', 'Ghi chú chỉ hiện sau khi bạn trả lời đúng. Enter để xuống dòng, Ctrl + Enter để lưu.'),
        h('div', { class: 'actions' }, h('span', { class: 'grow' }, aiBtn, ' ', msg),
          btn('Hủy', { kind: 'subtle', onclick: onClose }), btn('Lưu', { kind: 'primary', onclick: save })))));
}

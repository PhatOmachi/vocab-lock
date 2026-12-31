/* Nội dung bong bóng dịch theo từng loại kết quả. Mỗi hàm điền `body` (thân) và `foot` (chân) của bong bóng `b`:
   b = { text, context, quick, deep, body, foot, actions }
   actions = { save(từ, dữ liệu điền sẵn, câu), again(tuỳ chọn), openAiSettings(), resized() } */

import { meanings } from '../../core/words/grading.js';
import { h } from '../../ui/dom.js';
import { explainBtn } from '../../ui/explain.js';
import { MACHINE_NAMES } from '../../ui/machine-names.js';
import { pronRow, speakerBtn } from '../../ui/speech.js';
import { btn, copyBtn, exampleBlock, lozenge, message, setMsg, wordRow } from '../../ui/widgets.js';

const spacer = () => h('span', { class: 'grow' });

export const isLong = (text) => String(text || '').length > 90 || /\n/.test(text || '');

/** Từng dòng của bản dịch nhiều dòng: mục danh sách tách dấu đầu dòng ra, dòng trống thành khoảng cách */
function textLines(text) {
  let gap = false;
  return text.split('\n').map((line) => {
    if (!line.trim()) { gap = true; return null; }
    const [, pad, mark, rest] = line.match(/^( *)(?:(\d{1,3}[.)]|[-–•*])\s+)?(.*)$/);
    const el = h('div', { class: `ln${mark ? ' li' : ''}${gap ? ' gap' : ''}` }, mark ? h('span', { class: 'mk' }, /\d/.test(mark) ? mark : '•') : null, mark ? h('span', {}, rest) : rest);
    if (pad) el.style.paddingLeft = `${pad.length * 8}px`;
    gap = false;
    return el;
  });
}

/** Bản dịch dài: chữ nhỏ hơn + cuộn riêng trong khung để không bị cắt */
export const bigText = (text) => h('div', { class: isLong(text) ? 'tbig long' : 'tbig' }, ...(/\n/.test(text || '') ? textLines(text) : [text]));

/** Chi tiết nhiều dòng: dòng "Nhãn: giá trị" in đậm nhãn */
function detailBlock(detail) {
  const lines = String(detail || '').split('\n').map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return null;
  return h('div', { class: 'detail' }, lines.map((line) => {
    const m = line.match(/^([^:：]{1,30})[:：]\s*(.*)$/);
    return m && m[2].trim() ? h('div', { class: 'dl' }, h('b', {}, m[1].trim()), ': ', m[2].trim()) : h('div', { class: 'dl' }, line);
  }));
}

const fill = (el, ...kids) => el.replaceChildren(...kids.filter((k) => k != null && k !== false && k !== ''));
const settingsBtn = (b) => btn('Mở cài đặt AI', { kind: 'primary', onclick: b.actions.openAiSettings });

/** Bản dịch thường tắt suy nghĩ cho nhanh; nút này dịch lại đúng đoạn đó, có suy nghĩ (chậm hơn) */
const deepBtn = ({ session }, b, current) => (b.deep || session.settings.aiNoThink === false ? null
  : btn('Dịch kỹ hơn', { onclick: () => b.actions.again({ deep: true, prev: current }) }));

const explain = (ctx, b, vi) => explainBtn(ctx, b.body, () => ({ en: b.text, vi, context: b.context }), { onResize: b.actions.resized });

export function showNoModel(ctx, b) {
  fill(b.body, message('info', 'Chưa cấu hình mô hình AI'));
  fill(b.foot, spacer(), settingsBtn(b));
}

export function showError({ session }, b, r) {
  fill(b.body, message('error', (r && r.error) || `Không gọi được ${session.aiName}.`));
  fill(b.foot, spacer(), r && r.code === 'no-key' ? settingsBtn(b)
    : b.deep ? btn('Về bản dịch thường', { onclick: () => b.actions.again({ forceAi: true }) }) : null);
}

/** Kết quả cho một từ / cụm từ */
export function showWord(ctx, b, r) {
  const pron = pronRow(ctx, () => b.text);
  pron.setAi({ ipa: r.ipaAI, reading: r.reading });
  fill(b.body, pron.row,
    r.pos || r.reading ? h('div', { class: 'tmeta' }, r.pos ? lozenge(r.pos) : null, r.reading ? h('span', {}, `đọc: ${r.reading}`) : null) : null,
    r.vi ? bigText(r.vi) : null, detailBlock(r.detail), exampleBlock(r.example, r.exampleVi));
  const extras = { pos: r.pos, ipaAI: r.ipaAI, reading: r.reading, example: r.example, exampleVi: r.exampleVi };
  fill(b.foot, btn('Lưu vào danh sách', { kind: 'primary', onclick: () => b.actions.save(b.text, { vi: r.vi, extras }) }), spacer(),
    copyBtn(() => r.vi), deepBtn(ctx, b, r.vi), explain(ctx, b, r.vi));
}

/** Kết quả cho một câu / đoạn, kèm các từ nên học */
export function showSentence(ctx, b, r) {
  const words = (Array.isArray(r.words) ? r.words : []).filter((w) => w && w.en);
  fill(b.body, r.translation ? bigText(r.translation) : null, detailBlock(r.detail),
    words.length ? h('div', { class: 'twords' }, words.map((w) => wordRow(w, () => b.actions.save(w.en, { vi: w.vi }, b.text)))) : null);
  fill(b.foot, spacer(), copyBtn(() => r.translation), deepBtn(ctx, b, r.translation), explain(ctx, b, r.translation));
}

/** Từ đã có trong danh sách: hiện nghĩa đã lưu, không tốn lượt gọi AI */
export function showSaved(ctx, b, w) {
  const pron = pronRow(ctx, () => b.text, { readingText: w.reading });
  if (w.ipaAI) pron.setAi({ ipa: w.ipaAI, reading: w.reading });
  fill(b.body, pron.row,
    h('div', { class: 'tmeta' }, w.pos ? lozenge(w.pos) : null, h('span', {}, 'Đã lưu trong danh sách')),
    bigText(meanings(w.vi).join(', ') || w.vi), b.quick ? null : exampleBlock(w.example, w.exampleVi));
  fill(b.foot, btn('Sửa', { onclick: () => b.actions.save(b.text, {}) }), spacer(), copyBtn(() => w.vi),
    btn('Dịch bằng AI', { onclick: () => b.actions.again({ quick: b.quick, forceAi: true }) }));
}

/**
 * Dịch nhanh. Trả hàm update(r, { waiting }): gọi lần nữa thì thay chữ tại chỗ, không vẽ lại hộp.
 * waiting: r là bản dịch máy hiện tạm, AI còn đang dịch
 */
export function showQuick(ctx, b) {
  let now = null, big = null, pron = null;
  const source = h('div', { 'aria-live': 'polite' });

  function first(r) {
    // Từ / cụm ngắn: loa + phiên âm như bản chi tiết; câu dài: chỉ nút loa (không tra từ điển)
    if (b.text.split(/\s+/).length <= 4) pron = pronRow(ctx, () => b.text, { readingText: r.reading });
    fill(b.body, pron ? pron.row : h('div', { class: 'pron' }, speakerBtn(ctx.speak, () => b.text, 'Nghe đọc')), big = bigText(r.vi), source);
    fill(b.foot,
      btn('Lưu', { kind: 'primary', onclick: () => b.actions.save(b.text, { vi: now.vi, extras: { reading: now.reading }, source: now.source, aiFill: true }) }),
      spacer(), copyBtn(() => now.vi), btn('Chi tiết', { onclick: () => b.actions.again({}) }));
  }

  return (r, { waiting = false } = {}) => {
    const isFirst = !now;
    now = r;
    if (isFirst) first(r);
    else {
      const next = bigText(r.vi);
      big.replaceWith(next);
      big = next;
      if (r.reading && pron) pron.setAi({ reading: r.reading });
    }
    const machine = MACHINE_NAMES[r.source];
    if (waiting) return setMsg(source, 'info', `${machine} dịch tạm · AI đang dịch…`, { loading: true });
    source.className = 'imsg info';
    source.textContent = r.aiError ? `${machine} · AI chưa dịch được: ${r.aiError}`
      : machine ? `${machine} · bấm Chi tiết để AI dịch kỹ hơn` : `${ctx.session.aiName} · bấm Chi tiết để xem giải thích`;
  };
}

/** Bản dịch chảy dần. Trả hàm update(chữ đã có) */
export function showStreaming(b) {
  let line = null;
  return (text) => {
    if (!line) fill(b.body, line = bigText(''), message('ai', 'Đang tải chi tiết…', { loading: true }));
    const next = bigText(text);
    line.replaceWith(next);
    line = next;
  };
}

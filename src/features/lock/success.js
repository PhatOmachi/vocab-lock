/* Màn "đúng rồi": từ, nghĩa, ví dụ, số lần đúng sai; tự mở khóa sau 10 giây */

import { h } from '../../ui/dom.js';
import { explainBtn } from '../../ui/explain.js';
import { pronRow } from '../../ui/speech.js';
import { btn, exampleBlock, lozenge, sectionMsg, setMsg } from '../../ui/widgets.js';

const AUTO_CLOSE_S = 10;

function headline(word, { ai, reason, speak, autoLearned }, aiName) {
  if (ai) return sectionMsg('discovery', `${aiName} chấp nhận câu trả lời`, reason || null);
  if (speak) return sectionMsg('success', 'Phát âm chuẩn rồi!', `Deepgram nghe được “${speak.heard}”${speak.conf ? ` · độ rõ ${speak.conf}%` : ''}.`);
  return sectionMsg('success', 'Chính xác!', autoLearned ? `Đúng ${word.streak} lần liên tiếp — đã tự đánh dấu là thuộc 🎉` : null);
}

function wordCard(ctx, w) {
  const stat = (label, n) => h('span', {}, `${label} `, h('b', {}, String(n || 0)));
  return h('div', { class: 'wordcard' },
    h('div', { class: 'word small' }, w.en),
    pronRow(ctx, () => w.en).row,
    w.pos || w.note ? h('div', { class: 'meta' }, w.pos ? lozenge(w.pos) : null, w.note ? h('span', { class: 'note-text' }, w.note) : null) : null,
    h('div', { class: 'meaning' }, w.vi),
    exampleBlock(w.example, w.exampleVi),
    h('div', { class: 'stats' }, stat('Đúng', w.correct), stat('Sai', w.wrong), stat('Liên tiếp', w.streak)));
}

/** Câu trả lời được AI chấp nhận: cho thêm vào danh sách nghĩa để lần sau khớp ngay */
function addMeaning({ send }, w, answer) {
  const msg = h('div', { class: 'imsg' });
  const add = btn(`Thêm “${answer}” vào nghĩa`, { kind: 'discovery', icon: 'plus' });
  add.addEventListener('click', async () => {
    add.disabled = true;
    const r = await send({ type: 'addMeaning', wordId: w.id, meaning: answer });
    if (r && r.ok) { add.remove(); setMsg(msg, 'success', 'Đã thêm vào danh sách nghĩa.'); }
    else { add.disabled = false; setMsg(msg, 'error', 'Không thêm được.'); }
  });
  return h('div', {}, add, msg);
}

/**
 * result: { ai, reason, answer } | { speak } | {}, kèm autoLearned
 * onDone(markLearned); isHovered(): đang rê chuột trên hộp thì ngừng đếm
 */
export function showSuccess(ctx, { body, foot, word, result, isHovered, onDone }) {
  const go = btn('Tiếp tục', { kind: 'primary', onclick: () => onDone(false) });
  const label = go.querySelector('span');
  body.replaceChildren(headline(word, result, ctx.session.aiName), wordCard(ctx, word));
  if (result.ai && result.answer) body.append(addMeaning(ctx, word, result.answer));

  let left = AUTO_CLOSE_S;
  const paint = () => { label.textContent = `Tiếp tục (${left})`; };
  const timer = setInterval(() => {
    if (isHovered()) return;
    left--;
    if (left <= 0) onDone(false);
    else paint();
  }, 1000);
  const stop = () => { clearInterval(timer); label.textContent = 'Tiếp tục'; };
  paint();

  const explain = ctx.session.caps.llm
    ? explainBtn(ctx, body, () => ({ en: word.en, vi: word.vi, context: word.context || word.example }), { onStart: stop }) : null;
  const learned = result.autoLearned ? null : btn('Đã thuộc, không hỏi lại', { kind: 'subtle', onclick: () => onDone(true) });
  foot.replaceChildren(...[h('span', { class: 'left' }), explain, learned, go].filter(Boolean));
  return { focus: () => go, stop };
}

/* Màn hình khóa: hiện câu hỏi đang chờ, chấm, và chỉ mở khi trả lời đúng */

import { MODE_LABELS } from '../../core/quiz/modes.js';
import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icon.js';
import { pronRow } from '../../ui/speech.js';
import { lozenge, setMsg } from '../../ui/widgets.js';
import { ANSWERS } from './answers.js';
import { createFreeze } from './freeze.js';
import { questionOf } from './questions.js';
import { showSuccess } from './success.js';

export function createLockScreen(ctx) {
  const { send, session, host, stage } = ctx;
  const freeze = createFreeze({ host, shouldPause: () => session.settings.pauseMedia !== false });
  let lock = null; // câu hỏi đang hiện

  /** Con trỏ luôn ở trong hộp khóa, trang không giành được */
  function focus() {
    if (!lock) return;
    const t = lock.view.focus();
    if (t && host.root.activeElement !== t) t.focus({ preventScroll: true });
  }

  function paintAttempts() {
    const { q, question, view, left, hint } = lock, n = lock.attempts;
    left.textContent = n ? `Đã sai ${n} lần` : '';
    if (question.onAttempt) question.onAttempt(n, q);
    hint.replaceChildren(...(view.hintFor ? view.hintFor(n) : []));
  }

  function shake() {
    const m = lock.modal;
    m.classList.remove('shake');
    void m.offsetWidth; // tính lại bố cục để hiệu ứng chạy lại từ đầu
    m.classList.add('shake');
  }

  const asking = (mine) => lock === mine && !mine.done && !mine.busy;

  /** Các việc phần trả lời gọi về. mine: câu hỏi lúc tạo, để câu trả lời tới trễ không rơi vào câu khác */
  const callbacks = (mine) => ({
    async correct(result = {}) {
      if (!asking(mine)) return;
      mine.busy = true;
      if (mine.view.cancel) mine.view.cancel();
      const r = await send({ type: 'quizCorrect', wordId: mine.wordId });
      if (lock !== mine) return;
      mine.done = true;
      mine.view = showSuccess(ctx, {
        body: mine.body, foot: mine.foot, word: (r && r.word) || mine.q.word, result: { ...result, autoLearned: !!(r && r.autoLearned) },
        isHovered: () => mine.hover, onDone: finish
      });
      setTimeout(focus, 30);
    },
    wrong(text) {
      if (!asking(mine)) return;
      mine.attempts++;
      setMsg(mine.msg, 'error', mine.question.answer === 'text' ? `Chưa đúng rồi. ${text || 'Thử lại nhé!'}` : text);
      if (mine.view.onWrong) mine.view.onWrong();
      shake();
      paintAttempts();
      send({ type: 'quizWrong', wordId: mine.wordId });
      setTimeout(focus, 0);
    },
    /** Quên từ: tính như sai đủ 3 lần để hiện luôn đáp án (vẫn phải gõ lại mới mở khóa) */
    reveal() {
      if (!asking(mine)) return;
      mine.attempts = Math.max(mine.attempts + 1, 3);
      setMsg(mine.msg, 'info', 'Đáp án ở bên dưới — gõ lại để mở khóa nhé.');
      mine.view.onReveal();
      paintAttempts();
      focus();
      send({ type: 'quizWrong', wordId: mine.wordId, reveal: true });
    },
    switchToMeaning() {
      if (!asking(mine)) return;
      if (mine.view.cancel) mine.view.cancel();
      send({ type: 'quizSwitch', wordId: mine.wordId });
    }
  });

  async function finish(markLearned) {
    if (!lock) return;
    const { wordId } = lock;
    hide();
    await send({ type: 'quizFinish', wordId, markLearned });
  }

  function hide({ resume = true } = {}) {
    if (!lock) return;
    const { view, overlay } = lock;
    lock = null;
    stage.locked = false;
    if (view.cancel) view.cancel();
    if (view.stop) view.stop();
    overlay.remove();
    freeze.stop({ resume });
  }

  /** pending: câu hỏi đang chờ { wordId, mode, startedAt, attempts, … } */
  function show(pending, word) {
    const q = { word, data: pending };
    const question = questionOf(pending.mode, q);
    const sig = `${pending.wordId}|${question.id}|${pending.startedAt}`;
    if (lock && lock.sig === sig) { // cùng câu hỏi, có thể vừa trả lời sai ở tab khác
      lock.attempts = Math.max(lock.attempts, pending.attempts || 0);
      if (!lock.done) paintAttempts();
      return;
    }
    hide({ resume: false }); // đổi sang câu hỏi khác: giữ trạng thái tạm dừng, chưa phát lại
    stage.clear();
    stage.locked = true;
    if (question.sound) q.pron = pronRow(ctx, () => word.en);

    const badge = question.badge && question.badge(q);
    const msg = h('div', { class: 'imsg', 'aria-live': 'polite' }), hint = h('div', { class: 'hint' }), left = h('span', { class: 'left' });
    const body = h('div', { class: 'mbody' }), foot = h('footer', { class: 'mfoot' });
    const modal = h('form', {
      class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Vocab Lock – ôn từ vựng', novalidate: true,
      onsubmit: (e) => { e.preventDefault(); if (lock && !lock.done && lock.view.submit) lock.view.submit(); },
      onmouseenter: () => { if (lock) lock.hover = true; },
      onmouseleave: () => { if (lock) lock.hover = false; }
    },
    h('header', { class: 'mhead' },
      h('h1', { class: 'mtitle' }, 'Ôn từ vựng'),
      lozenge(MODE_LABELS[question.id], 'info'),
      badge ? lozenge(badge, 'discovery') : null,
      h('span', { class: 'lockinfo', title: 'Trả lời đúng để mở khóa trình duyệt' }, icon('lock', 12), 'Đang khóa')),
    body, foot);
    const mine = lock = {
      sig, wordId: word.id, q, question, attempts: pending.attempts || 0, done: false, busy: false, hover: false,
      msg, hint, left, body, foot, modal, overlay: h('div', { class: 'blanket' }, modal)
    };
    mine.view = ANSWERS[question.answer](ctx, question, q, { msg, hint, on: callbacks(mine) });
    body.append(question.card(q), ...mine.view.body);
    foot.append(left, ...mine.view.foot);
    paintAttempts();

    host.show(mine.overlay);
    freeze.start();
    setTimeout(focus, 40);
    // Chỉ tab đang xem mới tự đọc
    if (session.settings.autoSpeak && q.pron && document.visibilityState === 'visible') setTimeout(() => { if (asking(mine)) q.pron.play(); }, 300);
  }

  host.on('keydown', (e) => { if (lock && !lock.done && lock.view.onKey) lock.view.onKey(e); });

  return {
    show, hide, focus,
    /** Đang ở màn "đúng rồi" của từ này */
    isDone: (wordId) => !!lock && lock.done && lock.wordId === wordId
  };
}

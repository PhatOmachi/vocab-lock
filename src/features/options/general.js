/* Mục "Cài đặt chung": lịch hỏi, cách chấm, phát âm và các kiểu câu hỏi */

import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icon.js';
import { MODE_LABELS } from '../../core/quiz/modes.js';
import { $ } from '../../ui/static-page.js';
import { lozenge } from '../../ui/widgets.js';
import { bindFields, check, choice, clampInt, number } from './fields.js';
import { setupSelect } from './parts.js';

const MAX_MINUTES = 1440;

/* needs(state): những thứ còn thiếu để dùng kiểu này; tags(state): nhãn thêm */
const MODES = {
  meaning: { desc: 'Hiện từ tiếng Anh, bạn gõ nghĩa tiếng Việt.' },
  reverse: { desc: 'Hiện nghĩa tiếng Việt, bạn gõ lại từ tiếng Anh.' },
  choice: {
    desc: 'Chọn 1 trong 4 nghĩa. Cần ít nhất 4 từ có nghĩa khác nhau.',
    needs: ({ words }) => (words.length < 4 ? ['Cần ≥ 4 từ'] : [])
  },
  cloze: {
    desc: 'Điền từ vào câu. Có mô hình AI thì tạo câu mới mỗi lần; không có thì dùng câu ví dụ hoặc câu gốc lúc bạn lưu từ.',
    tags: ({ caps }) => [caps.llm ? lozenge(`Dùng ${caps.llmName}`, 'discovery') : lozenge('Tốt hơn khi có AI')]
  },
  speak: {
    desc: 'Đọc to từ vào micro, Deepgram nghe ra đúng từ thì mở khóa.',
    needs: ({ caps }) => (!caps.deepgram ? ['Cần Deepgram'] : !caps.mic ? ['Cần quyền micro'] : []),
    tags: () => [lozenge('Deepgram', 'discovery')]
  }
};

export function createGeneral({ state, send, flag }) {
  setupSelect('#sAccent');
  const fields = bindFields(state, {
    enabled: check('#sEnabled'), pauseMedia: check('#sPauseMedia'), ignoreAccents: check('#sAccents'),
    autoLearnStreak: number('#sAuto', 0, 50, 0), accent: choice('#sAccent'), autoSpeak: check('#sAutoSpeak')
  });

  function saveInterval() {
    const { minMinutes, maxMinutes } = state.settings;
    const min = clampInt($('#sMin').value, 1, MAX_MINUTES, minMinutes);
    state.save({ minMinutes: min, maxMinutes: Math.max(min, clampInt($('#sMax').value, 1, MAX_MINUTES, maxMinutes)) });
  }
  for (const sel of ['#sMin', '#sMax']) $(sel).addEventListener('change', saveInterval);

  /* ---------- kiểu câu hỏi ---------- */

  function setMode(mode, on) {
    const modes = { ...state.settings.modes, [mode]: on };
    if (!Object.values(modes).some(Boolean)) modes.meaning = true; // luôn còn ít nhất một kiểu
    state.save({ modes });
  }

  async function tryMode(mode) {
    const r = await send({ type: 'quizNow', mode });
    if (r && r.ok && r.already) flag('info', 'Đang có câu hỏi chờ', 'Trả lời câu hỏi hiện tại trên trang web trước đã.');
    else if (r && r.ok) flag('success', 'Đã gửi câu hỏi', 'Mở một trang web bất kỳ (vd Facebook) để thấy màn hình hỏi.');
    else if (r && r.reason === 'empty') flag('error', 'Chưa có từ nào đang học');
    else flag('error', 'Chưa dùng được kiểu này', 'Kiểm tra lại yêu cầu ghi bên cạnh (key, quyền micro, số lượng từ, câu ví dụ).');
  }

  function modeRow([mode, { desc, needs = () => [], tags = () => [] }]) {
    const missing = needs(state);
    return h('label', { class: 'mode' + (missing.length ? ' disabled' : '') },
      h('input', { type: 'checkbox', checked: !!state.settings.modes[mode], 'aria-label': MODE_LABELS[mode], onchange: (e) => setMode(mode, e.target.checked) }),
      h('div', { class: 'info' },
        h('div', { class: 't' }, MODE_LABELS[mode], tags(state), missing.map((x) => lozenge(x, 'warning'))),
        h('div', { class: 'd' }, desc)),
      h('button', { class: 'btn subtle', type: 'button', title: 'Hỏi thử kiểu này ngay', onclick: () => tryMode(mode) }, icon('play', 14), h('span', {}, 'Thử')));
  }
  function renderModes() {
    const box = $('#modes');
    if (!box.contains(document.activeElement)) box.replaceChildren(...Object.entries(MODES).map(modeRow));
  }

  return {
    onData: renderModes,
    onSettings() {
      fields.fill();
      $('#sMin').value = state.settings.minMinutes;
      $('#sMax').value = state.settings.maxMinutes;
      renderModes();
    }
  };
}

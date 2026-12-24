/* Nút loa, dòng phiên âm và thu âm trả lời */

import { ipaToVi } from '../core/speech/ipa-vi.js';
import { clean } from '../core/util/text.js';
import { h } from './dom.js';
import { icon } from './icon.js';
import { spinner } from './widgets.js';

const AGAIN_MS = 3000; // nhấn lại trong khoảng này thì đọc chậm

/** speak(en, nút): nhấn 1 lần đọc bình thường, nhấn lại ngay thì đọc chậm */
export function createSpeak(send) {
  let last = { en: '', at: 0, slow: false };
  return async (en, button) => {
    en = clean(en, 120);
    if (!en) return null;
    const now = Date.now();
    const slow = last.en === en && now - last.at < AGAIN_MS && !last.slow;
    last = { en, at: now, slow };
    if (button) {
      button.classList.add('playing');
      button.title = slow ? 'Đang đọc chậm…' : 'Nghe phát âm (nhấn lần nữa để nghe chậm)';
    }
    const r = await send({ type: 'speak', en, slow });
    if (button) setTimeout(() => button.classList.remove('playing'), 800);
    return r;
  };
}

export function speakerBtn(speak, getText, label = 'Nghe phát âm') {
  const b = h('button', {
    class: 'spk', type: 'button', title: `${label} (nhấn lần nữa để nghe chậm)`, 'aria-label': label,
    onclick: () => speak(getText(), b)
  }, icon('speaker', 15));
  return b;
}

/** Dòng phát âm: [loa] /phiên âm/ · đọc: … */
export function pronRow({ send, speak }, getText, { readingText = '' } = {}) {
  const ipa = h('span', { class: 'ipa', 'data-empty': '' });
  const reading = h('span', { class: 'reading' });
  const button = speakerBtn(speak, getText);
  const row = h('div', { class: 'pron' }, button, ipa, reading);
  let seq = 0;
  let state = { ipa: '', reading: readingText, fallbackIpa: '' };
  const paint = () => {
    const shown = state.ipa || state.fallbackIpa;
    if (shown || !ipa.getAttribute('data-empty')) ipa.textContent = shown;
    reading.textContent = state.reading ? `${shown ? '· ' : ''}đọc: ${state.reading}` : '';
  };
  /** Phiên âm / cách đọc do AI gợi ý (dùng khi từ điển không có) */
  const setAi = ({ ipa: aiIpa, reading: r }) => {
    state.fallbackIpa = aiIpa || '';
    state.reading = r || state.reading || (!state.ipa && aiIpa ? ipaToVi(aiIpa) : '');
    paint();
  };
  const refresh = async () => {
    const text = clean(getText(), 120);
    const my = ++seq;
    state = { ipa: '', reading: readingText, fallbackIpa: '' };
    ipa.textContent = '';
    ipa.setAttribute('data-empty', text ? 'đang tra phiên âm…' : '');
    button.disabled = !text;
    if (!text) { paint(); return; }
    const r = await send({ type: 'getPron', en: text });
    if (my !== seq) return;
    ipa.setAttribute('data-empty', '');
    state.ipa = (r && r.ipa) || '';
    state.reading = (r && r.reading) || state.reading || (r && r.readingAuto) || '';
    paint();
  };
  refresh();
  return { row, refresh, setAi, play: () => speak(getText(), button) };
}

/** Thu âm: start -> (tự dừng sau maxMs hoặc bấm lại) -> onResult({ ok, transcript, words } | { ok: false, error }) */
export function createRecorder(send, { lang, maxMs, onState, onResult }) {
  let state = 'idle', timer = null;
  const set = (s) => { state = s; onState(s); };
  async function start() {
    set('starting');
    const r = await send({ type: 'recStart', maxMs: maxMs + 1500 });
    if (state !== 'starting') return;
    if (!r || !r.ok) { set('idle'); onResult({ ok: false, error: (r && r.error) || 'unknown' }); return; }
    set('recording');
    timer = setTimeout(stop, maxMs);
  }
  async function stop() {
    clearTimeout(timer);
    if (state !== 'recording') return;
    set('processing');
    const r = await send({ type: 'recStop', lang });
    if (state !== 'processing') return;
    set('idle');
    onResult(r || { ok: false, error: 'unknown' });
  }
  return {
    toggle: () => (state === 'idle' ? start() : state === 'recording' ? stop() : null),
    cancel() {
      clearTimeout(timer);
      if (state === 'recording' || state === 'starting') send({ type: 'recCancel' });
      state = 'cancelled';
    }
  };
}

const REC_ERRORS = {
  'no-key': 'Chưa cấu hình Deepgram trong Cài đặt.',
  'mic-denied': 'Chưa cấp quyền micro — vào Cài đặt › AI & giọng nói để cấp quyền.',
  'mic-error': 'Không mở được micro.',
  empty: 'Không thu được âm thanh, thử lại nhé.',
  auth: 'Key Deepgram không hợp lệ.',
  network: 'Không kết nối được Deepgram.'
};
export const recError = (code) => REC_ERRORS[code] || 'Nhận diện giọng nói bị lỗi, thử lại nhé.';

/** Hình trên nút micro theo trạng thái thu âm */
export const micFace = (state, size) => (state === 'processing' || state === 'starting' ? spinner() : icon(state === 'recording' ? 'stop' : 'mic', size));

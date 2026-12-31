/* Ba cách trả lời trên màn hình khóa. Mỗi cách trả:
   body   phần tử đặt dưới thẻ câu hỏi (kèm dòng thông báo `msg` và gợi ý `hint` của màn hình khóa)
   foot   phần tử ở chân hộp
   focus()        phần tử nên nhận con trỏ
   hintFor(n)     gợi ý sau n lần sai
   submit(), onKey(e), onWrong(), onReveal(), cancel()   tuỳ cách
   `on` = { correct(kết quả), wrong(lời nhắn), reveal(), switchToMeaning() } do màn hình khóa đưa vào */

import { clean } from '../../core/util/text.js';
import { maskWord, normEnglish } from '../../core/words/grading.js';
import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icon.js';
import { createRecorder, micFace, recError } from '../../ui/speech.js';
import { btn, setMsg } from '../../ui/widgets.js';

/** Nút micro nhỏ trong ô nhập: nói -> điền chữ vào ô -> tự gửi */
function micButton({ send }, { lang, input, msg, onDone }) {
  const title = lang === 'vi' ? 'Nói nghĩa tiếng Việt' : 'Nói từ tiếng Anh';
  const el = h('button', { class: 'ibtn', type: 'button', title, 'aria-label': 'Trả lời bằng giọng nói' }, icon('mic', 16));
  const recorder = createRecorder(send, {
    lang, maxMs: 5000,
    onState(s) {
      el.className = 'ibtn' + (s === 'recording' ? ' rec' : '');
      el.disabled = s === 'processing' || s === 'starting';
      el.replaceChildren(micFace(s, 16));
      if (s === 'recording') setMsg(msg, 'info', 'Đang nghe… nói xong bấm nút đỏ (tự dừng sau 5 giây).');
      if (s === 'processing') setMsg(msg, 'info', 'Đang nhận diện giọng nói…', { loading: true });
    },
    onResult(r) {
      if (!r.ok) return setMsg(msg, 'error', recError(r.error));
      const text = (r.transcript || '').trim();
      if (!text) return setMsg(msg, 'error', 'Không nghe rõ, thử lại nhé.');
      input.value = text.replace(/[.!?]+$/, '');
      setMsg(msg, '', '');
      onDone();
    }
  });
  el.addEventListener('click', recorder.toggle);
  return { el, cancel: recorder.cancel };
}

function textAnswer(ctx, question, q, { msg, hint, on }) {
  const { send, session } = ctx;
  const input = h('input', { type: 'text', placeholder: question.placeholder, autocomplete: 'off', spellcheck: 'false', 'aria-label': question.label });
  const box = h('div', { class: 'tf' }, input);
  const submitBtn = btn('Trả lời', { kind: 'primary', type: 'submit' });
  let busy = false, mic = null;
  const setBusy = (b) => { busy = submitBtn.disabled = input.readOnly = b; };
  input.addEventListener('input', () => box.classList.remove('invalid'));

  /** Không khớp chữ -> nhờ AI xem có đúng ý không */
  async function askAi(text) {
    setBusy(true);
    setMsg(msg, 'ai', `${session.aiName} đang xem câu trả lời của bạn…`, { loading: true });
    const r = await send({ type: 'aiGrade', wordId: q.word.id, answer: text });
    if (!input.isConnected) return;
    setBusy(false);
    if (r && r.ok && r.correct) on.correct({ ai: true, reason: r.reason, answer: clean(text, 80) });
    else on.wrong(r && r.ok ? r.reason : `(Không chấm được bằng AI: ${(r && r.error) || 'lỗi'})`);
  }

  function submit() {
    if (busy) return;
    const text = input.value;
    if (!text.trim()) return input.focus({ preventScroll: true });
    // Gõ "." = quên từ
    if (text.trim() === '.') return on.reveal();
    if (question.isRight(text, q, session.settings)) return on.correct();
    if (question.aiGrade && session.caps.llm && session.settings.aiGrade) return askAi(text);
    on.wrong();
  }

  if (session.settings.voiceAnswer && session.caps.deepgram) {
    mic = micButton(ctx, { lang: question.lang, input, msg, onDone: submit });
    box.append(mic.el);
  }

  return {
    body: [h('div', { class: 'field' }, h('label', { class: 'flabel' }, question.label), box, msg, hint)],
    foot: [submitBtn],
    focus: () => input,
    submit,
    hintFor(n) {
      const targets = question.targets(q), many = targets.length > 1;
      if (n >= 3) {
        return [many ? 'Các đáp án: ' : 'Đáp án là ', ...targets.flatMap((t, i) => [i ? ', ' : '', h('b', {}, t)]),
          many ? ' — gõ lại 1 trong số đó để mở khóa nhé.' : ' — gõ lại để mở khóa nhé.'];
      }
      const masked = n < 1 ? [] : [many ? `Gợi ý (gõ 1 trong ${targets.length} nghĩa): ` : 'Gợi ý: ', ...targets.flatMap((t) => [h('code', {}, maskWord(t)), ' '])];
      return [...masked, h('div', { class: 'forgot-tip' }, 'Quên rồi? Gõ ', h('code', {}, '.'), ' rồi Enter để xem đáp án.')];
    },
    onWrong() { box.classList.add('invalid'); input.select(); },
    onReveal() { box.classList.remove('invalid'); input.value = ''; },
    cancel() { if (mic) mic.cancel(); }
  };
}

function choiceAnswer(ctx, question, q, { msg, on }) {
  const options = q.data.choices.map((c, i) => {
    const b = h('button', {
      type: 'button', class: 'opt',
      onclick() {
        if (b.disabled) return;
        if (c.correct) { b.classList.add('right'); on.correct(); return; }
        b.classList.add('wrong');
        b.disabled = true;
        on.wrong('Chưa đúng, chọn lại nhé.');
      }
    }, h('span', { class: 'key' }, 'ABCD'[i]), h('span', {}, c.text));
    return b;
  });
  return {
    body: [h('div', { class: 'choices', role: 'group', 'aria-label': 'Các đáp án' }, options), msg],
    foot: [h('span', { class: 'kbd-tip' }, 'Phím tắt: A · B · C · D')],
    focus: () => options.find((o) => !o.disabled),
    /** Phím A–D hoặc 1–4 chọn đáp án */
    onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const letter = 'abcd'.indexOf(e.key.toLowerCase());
      const o = options[letter >= 0 ? letter : '1234'.indexOf(e.key)];
      if (o) { e.preventDefault(); o.click(); }
    }
  };
}

const SPEAK_LABELS = {
  starting: 'Đang mở micro…', recording: 'Đang nghe… bấm lại để dừng (tự dừng sau 3 giây)',
  processing: 'Đang nhận diện…', idle: 'Bấm micro rồi đọc to từ ở trên'
};

/** Nghe đúng từ thì trả { heard, conf: độ rõ % }, không thì null */
function matchSpeech(r, en) {
  const target = normEnglish(en), heard = normEnglish(r.transcript);
  if (!heard || !` ${heard} `.includes(` ${target} `)) return null;
  const parts = target.split(' ');
  const confs = (r.words || []).filter((x) => parts.includes(normEnglish(x.word))).map((x) => x.confidence || 0);
  return { heard: r.transcript.trim(), conf: confs.length ? Math.round((confs.reduce((a, b) => a + b, 0) / confs.length) * 100) : 0 };
}

function speakAnswer({ send }, question, q, { msg, hint, on }) {
  const mic = h('button', { type: 'button', class: 'mic-big', 'aria-label': 'Bấm để nói' }, icon('mic', 26));
  const label = h('div', { class: 'mic-label' }, SPEAK_LABELS.idle);
  const recorder = createRecorder(send, {
    lang: 'en', maxMs: 3500,
    onState(s) {
      mic.className = 'mic-big' + (s === 'recording' ? ' rec' : s === 'processing' || s === 'starting' ? ' busy' : '');
      mic.replaceChildren(micFace(s, 26));
      label.textContent = SPEAK_LABELS[s] || '';
    },
    onResult(r) {
      if (!mic.isConnected) return;
      if (!r.ok) return setMsg(msg, 'error', recError(r.error)); // lỗi kỹ thuật không tính là sai
      const speak = matchSpeech(r, q.word.en);
      if (speak) return on.correct({ speak });
      const heard = (r.transcript || '').trim();
      on.wrong(heard ? `Nghe được “${heard}” — chưa khớp, đọc lại nhé.` : 'Không nghe rõ, đọc lại to hơn nhé.');
    }
  });
  mic.addEventListener('click', recorder.toggle);
  return {
    body: [h('div', { class: 'speak' }, mic, label), msg, hint],
    foot: [btn('Gõ nghĩa thay vì nói', { kind: 'subtle', onclick: on.switchToMeaning })],
    focus: () => mic,
    hintFor: (n) => (n >= 2 ? ['Mẹo: bấm nút loa để nghe mẫu, nhấn 2 lần để nghe chậm.'] : []),
    cancel: recorder.cancel
  };
}

export const ANSWERS = { text: textAnswer, choice: choiceAnswer, speak: speakAnswer };

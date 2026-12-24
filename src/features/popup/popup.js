/* Popup: số từ đã lưu, giờ hỏi kế tiếp và ô thêm từ nhanh */

import { clean, wordKey } from '../../core/util/text.js';
import { icon } from '../../ui/icon.js';
import { createSpeak } from '../../ui/speech.js';
import { $, drawIcons } from '../../ui/static-page.js';
import { autoGrow, fillAiPanel, setMsg, submitOnCtrlEnter } from '../../ui/widgets.js';

const LOOKUP_MS = 450; // ngừng gõ bao lâu thì tra phiên âm
const MAX_SELECTION = 60;

function timeLeft(ms) {
  if (ms <= 60000) return 'dưới 1 phút';
  const m = Math.round(ms / 60000);
  return m < 60 ? `${m} phút` : `${Math.floor(m / 60)} giờ ${m % 60} phút`;
}

function nextQuizText({ pendingQuiz, settings, nextQuizAt }, learning) {
  if (pendingQuiz) return 'Đang có câu hỏi chờ bạn trả lời trên trang web.';
  if (!settings.enabled) return 'Đang tắt hỏi ngẫu nhiên.';
  if (!learning) return 'Thêm vài từ để bắt đầu được hỏi nhé.';
  return `Câu hỏi tiếp theo trong khoảng ${timeLeft(nextQuizAt - Date.now())}.`;
}

/** client: cổng tới lõi. browser: { selectedText(), openOptions() } */
export function createPopup({ client, browser }) {
  const { send, storage } = client;
  const speak = createSpeak(send);
  const en = $('#en'), vi = $('#vi'), note = $('#note'), aiBtn = $('#aiBtn');
  const say = (...args) => setMsg($('#addMsg'), ...args);
  const growNote = autoGrow(note, 140, 2);

  let aiName = 'AI';
  let extras = {};       // phần AI gợi ý thêm, lưu kèm từ
  let viFromAi = false;  // nghĩa do AI điền thì lần sau được thay; người dùng gõ thì giữ
  let saved = [];

  async function render() {
    const d = await client.getState();
    const learned = d.words.filter((w) => w.learned).length, learning = d.words.length - learned;
    saved = d.words;
    aiName = d.caps.llmName || 'AI';
    $('#cTotal').textContent = d.words.length;
    $('#cLearning').textContent = learning;
    $('#cLearned').textContent = learned;
    $('#enabled').checked = !!d.settings.enabled;
    aiBtn.hidden = !d.caps.llm;
    $('#next').textContent = nextQuizText(d, learning);
    $('#status').className = `smsg ${d.pendingQuiz ? 'warning' : 'neutral'}`;
  }

  /* ---------- phát âm ---------- */

  let lookup = 0, timer = 0, pron = { ipa: '', reading: '' };
  function paintPron() {
    const ipa = pron.ipa || extras.ipaAI || '', reading = pron.reading || extras.reading || '';
    $('#ipa').textContent = ipa;
    $('#reading').textContent = reading ? `${ipa ? '· ' : ''}đọc: ${reading}` : '';
  }
  async function refreshPron() {
    const text = clean(en.value, 120), mine = ++lookup;
    pron = { ipa: '', reading: '' };
    $('#pron').hidden = !text;
    $('#ipa').textContent = text ? 'đang tra phiên âm…' : '';
    $('#reading').textContent = '';
    if (!text) return;
    const r = await send({ type: 'getPron', en: text });
    if (mine !== lookup) return;
    pron = { ipa: (r && r.ipa) || '', reading: (r && r.reading) || '' };
    paintPron();
  }

  /* ---------- thêm từ ---------- */

  function setExtras(next) {
    extras = next;
    fillAiPanel($('#aiPanel'), extras);
  }

  /** Từ đã có trong danh sách thì điền sẵn nghĩa và ghi chú */
  function fillExisting() {
    const w = en.value.trim() && saved.find((x) => wordKey(x.en) === wordKey(en.value));
    if (!w || vi.value) return;
    vi.value = w.vi;
    note.value = w.note || '';
    growNote();
    say('info', 'Từ này đã có — sửa nghĩa nếu muốn cập nhật.');
  }

  async function suggest() {
    const text = en.value.trim();
    if (!text) { say('error', 'Nhập từ tiếng Anh trước đã.'); en.focus(); return; }
    aiBtn.disabled = true;
    say('ai', `${aiName} đang tra từ…`, { loading: true });
    const r = await send({ type: 'aiFill', en: text });
    aiBtn.disabled = false;
    if (!r || !r.ok) { say('error', (r && r.error) || `Không gọi được ${aiName}.`); return; }
    if (!vi.value.trim() || viFromAi) { vi.value = r.vi; viFromAi = true; }
    setExtras({ pos: r.pos, ipaAI: r.ipaAI, reading: r.reading, example: r.example, exampleVi: r.exampleVi });
    paintPron();
    say('ai', `Đã điền gợi ý từ ${aiName} — kiểm tra lại rồi bấm Lưu.`);
  }

  async function save() {
    const r = await send({ type: 'addWord', en: en.value, vi: vi.value, note: note.value, ...extras });
    if (!r || !r.ok) { say('error', (r && r.error) || 'Không lưu được.'); return; }
    say('success', r.status === 'updated' ? 'Đã cập nhật.' : 'Đã lưu vào danh sách học.');
    en.value = vi.value = note.value = '';
    growNote();
    setExtras({});
    refreshPron();
    en.focus();
  }

  /** Điền sẵn từ vừa chọn lưu ở trang không mở được hộp lưu, hoặc chữ đang bôi đen */
  async function prefill() {
    const { draftWord } = await storage.get('draftWord');
    if (draftWord) await storage.remove('draftWord');
    const picked = draftWord ? '' : await browser.selectedText();
    const text = draftWord || (picked.length <= MAX_SELECTION ? picked.replace(/\s+/g, ' ') : '');
    if (!text) { en.focus(); return; }
    en.value = text;
    refreshPron();
    fillExisting();
    vi.focus();
  }

  /* ---------- nối sự kiện ---------- */

  drawIcons();
  $('#spk').append(icon('speaker', 15));
  $('#spk').addEventListener('click', () => speak(en.value, $('#spk')));
  en.addEventListener('input', () => {
    setExtras({});
    clearTimeout(timer);
    timer = setTimeout(refreshPron, LOOKUP_MS);
  });
  en.addEventListener('change', fillExisting);
  vi.addEventListener('input', () => { viFromAi = false; });
  aiBtn.addEventListener('click', suggest);
  submitOnCtrlEnter($('#addForm'));
  $('#addForm').addEventListener('submit', (e) => { e.preventDefault(); save(); });
  $('#enabled').addEventListener('change', (e) => send({ type: 'patchSettings', patch: { enabled: e.target.checked }, reschedule: true }));
  $('#quizNow').addEventListener('click', async () => {
    const r = await send({ type: 'quizNow' });
    if (r && r.ok) say('success', 'Đã gửi câu hỏi — xem trang web đang mở (không hiện ở trang edge:// hay tab mới).');
    else say('error', 'Chưa có từ nào đang học để hỏi.');
  });
  $('#openOptions').addEventListener('click', () => browser.openOptions());
  storage.watch(render);
  render().then(prefill);
}

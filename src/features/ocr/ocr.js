/* Dịch vùng màn hình bằng AI: chọn vùng -> chụp -> hiện bản dịch đè lên đúng chỗ chữ gốc */

import { afterTwoFrames, h } from '../../ui/dom.js';
import { explainBtn } from '../../ui/explain.js';
import { placeNear } from '../../ui/place.js';
import { actionBtn, btn, closeBtn, copyText, message, wordRow } from '../../ui/widgets.js';
import { copyPicture, downloadPicture, paint, pictureLayer, readPicture } from './picture.js';
import { createRegionPicker } from './region-picker.js';

const M = 8;
const WAIT_MS = 250; // khung chờ hiện trễ một chút để không lọt vào ảnh chụp
const MODES = [['vi', 'Bản dịch'], ['src', 'Gốc'], ['list', 'Danh sách']];

/** save(từ, { context, pre }): mở hộp lưu từ */
export function createOcr(ctx, { save }) {
  const { send, session, host, stage } = ctx;
  let job = null; // { rect, sx, sy, card, frame, timer, picture, canvas, toolbar, list, mode, modeBtns }

  const picker = createRegionPicker(ctx, run);
  const spacer = () => h('span', { class: 'grow' });

  function clearWaiting(j) {
    clearTimeout(j.timer);
    for (const k of ['frame', 'card']) if (j[k]) { j[k].remove(); j[k] = null; }
  }

  function close() {
    if (!job) return;
    const j = job;
    job = null;
    clearWaiting(j);
    for (const k of ['canvas', 'toolbar', 'list']) if (j[k]) j[k].remove();
  }

  /** Hộp nhỏ cạnh vùng chọn: đang đọc, lỗi, chưa có AI */
  function showCard(j, body, foot = []) {
    clearWaiting(j);
    j.card = h('div', { class: 'tpop ocrbox', role: 'dialog', 'aria-label': 'Dịch vùng chọn' },
      h('div', { class: 'phead' }, h('h2', { class: 'ptitle' }, 'Dịch vùng chọn'), closeBtn(close)),
      h('div', { class: 'pbody' }, body), h('div', { class: 'pfoot' }, foot));
    host.show(j.card);
    const { x, y, w, h: ht } = j.rect;
    placeNear(j.card, { left: x, top: y, right: x + w, bottom: y + ht });
  }

  const settingsBtn = () => btn('Mở cài đặt AI', { kind: 'primary', onclick: () => { send({ type: 'openOptions', page: 'ai' }); close(); } });

  function showWaiting(j) {
    showCard(j, message('ai', `${session.aiName} đang đọc ảnh…`, { loading: true }));
    j.frame = h('div', { class: 'ocrframe' });
    j.frame.style.width = `${j.rect.w}px`;
    j.frame.style.height = `${j.rect.h}px`;
    host.show(j.frame);
    follow();
  }

  const showError = (j, r) => showCard(j, message('error', (r && r.error) || `Không dịch được vùng đã chọn bằng ${session.aiName}.`),
    [spacer(), r && (r.code === 'no-vision' || r.code === 'no-key') ? settingsBtn() : null]);

  async function run(rect) {
    await afterTwoFrames(); // lớp phủ chọn vùng phải biến mất khỏi ảnh chụp
    if (!stage.claim()) return;
    const j = job = { rect, sx: window.scrollX, sy: window.scrollY, mode: 'vi' };
    const hasAi = await session.hasAi();
    if (job !== j) return;
    if (!hasAi) return showCard(j, message('info', 'Chưa cấu hình mô hình AI'), [spacer(), settingsBtn()]);

    j.timer = setTimeout(() => { if (job === j) showWaiting(j); }, WAIT_MS);
    const r = await send({ type: 'aiOcr', rect, dpr: window.devicePixelRatio || 1, vw: window.innerWidth, vh: window.innerHeight });
    clearTimeout(j.timer);
    if (job !== j) return;
    if (!r || !r.ok) return showError(j, r);
    const picture = await readPicture(r, rect);
    if (job !== j) return;
    if (!picture) return showError(j, { error: 'Không đọc được ảnh vùng đã chọn.' });

    clearWaiting(j);
    j.picture = picture;
    j.canvas = pictureLayer(picture, rect);
    j.toolbar = toolbar(j);
    host.show(j.canvas);
    host.show(j.toolbar);
    setMode(j, picture.preferList ? 'list' : 'vi');
  }

  function toolbar(j) {
    const { picture } = j;
    j.modeBtns = Object.fromEntries(MODES.map(([key, label]) => [key, h('button', { type: 'button', onclick: () => setMode(j, key) }, label)]));
    return h('div', { class: 'ocrtop', role: 'toolbar', 'aria-label': 'Công cụ dịch vùng' },
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Chế độ hiển thị bản dịch' }, Object.values(j.modeBtns)),
      actionBtn('Sao chép ảnh', async () => {
        if (await copyPicture(picture)) return 'Đã sao chép';
        return (await downloadPicture(picture)) ? 'Đã tải ảnh' : 'Không xuất được';
      }),
      btn('Tải ảnh', { kind: 'subtle', icon: 'download', onclick: () => { downloadPicture(picture); } }),
      actionBtn('Sao chép chữ', async () => {
        const text = (picture.vi || picture.text).trim();
        if (!text) return 'Không có chữ';
        return (await copyText(text)) ? 'Đã sao chép' : 'Không sao chép được';
      }),
      closeBtn(close));
  }

  function setMode(j, mode) {
    j.mode = mode;
    for (const [k, b] of Object.entries(j.modeBtns)) b.className = k === mode ? 'on' : '';
    j.canvas.style.display = mode === 'list' ? 'none' : 'block';
    if (mode !== 'list') paint(j.canvas, j.picture, mode === 'vi');
    else if (!j.list) j.list = host.show(listPanel(j.picture));
    if (j.list) j.list.hidden = mode !== 'list';
    follow();
  }

  function listPanel({ blocks, words, text, vi }) {
    const pairs = blocks.filter((b) => String(b.en || '').trim() || String(b.vi || '').trim());
    const body = h('div', {}, pairs.length
      ? h('div', { class: 'ocrpairs' }, pairs.map((b) => h('div', { class: 'ocrpair' }, h('div', { class: 'en' }, b.en || ''), h('div', { class: 'vi' }, b.vi || ''))))
      : h('div', { class: 'ocrnone' }, 'Không thấy chữ nào trong vùng đã chọn.'),
    words.length ? h('div', { class: 'twords' }, h('div', { class: 'prompt' }, 'Từ nên học'), words.map((w) => wordRow(w, () => {
      close();
      save(w.en, { context: text.slice(0, 400), pre: { vi: w.vi } });
    }))) : null);
    const canExplain = text.trim() && session.caps.llm;
    return h('div', { class: 'ocrlist', role: 'dialog', 'aria-label': 'Danh sách bản dịch' }, body,
      h('div', { class: 'pfoot' }, spacer(), canExplain ? explainBtn(ctx, body, () => ({ en: text, vi, context: '' })) : null));
  }

  /** Ảnh, khung chờ và thanh công cụ đi theo trang khi cuộn */
  function follow() {
    if (!job) return;
    const { rect, canvas, frame, toolbar: bar, list, mode } = job;
    const x = rect.x - (window.scrollX - job.sx), y = rect.y - (window.scrollY - job.sy);
    const put = (el, left, top) => { el.style.left = `${left}px`; el.style.top = `${top}px`; };
    for (const el of [canvas, frame]) if (el) put(el, x, y);
    if (!bar) return;

    const vw = window.innerWidth, vh = window.innerHeight, bh = bar.offsetHeight;
    const left = Math.max(M, Math.min(x, vw - bar.offsetWidth - M)), above = y - bh - M;
    let top = y + rect.h + M;
    if (top + bh > vh - M) top = above >= M ? above : Math.max(M, Math.min(top, vh - bh - M));
    put(bar, left, top);
    if (!list || mode !== 'list') return;
    const lh = list.offsetHeight;
    let at = top + bh + M;
    if (at + lh > vh - M) at = top - lh - M;
    if (at < M) at = Math.max(M, vh - lh - M);
    put(list, Math.max(M, Math.min(left, vw - list.offsetWidth - M)), at);
  }

  return stage.add({ start: picker.open, picker, close, follow, get isOpen() { return !!job; } });
}

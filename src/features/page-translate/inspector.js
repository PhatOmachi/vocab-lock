/* Soi câu: bấm vào câu đã dịch (hoặc nút 🔍 với câu nằm trong link) để xem cặp từ và ngữ pháp */

import { h, isTyping } from '../../ui/dom.js';
import { placeNear } from '../../ui/place.js';
import { createSentenceBox } from './sentence-box.js';

const HIDE_MS = 180; // đủ để rê chuột từ câu sang nút 🔍

const hasSelection = () => { const s = window.getSelection(); return !!s && !s.isCollapsed && !!String(s).trim(); };
const clamp = (v, max) => Math.round(Math.max(4, Math.min(v, max)));

export function createInspector({ host, send, article }) {
  let open = null;      // { sentence, box, anchor }
  let spoken = false;   // đã đọc câu đang mở một lần
  let finder = null, hideTimer = null, frame = 0, alive = true;
  const analyses = new Map(); // sid -> { state: loading | done | error, data, error }

  const sentenceAt = (e) => {
    const el = e.composedPath().find((n) => n.nodeType === 1 && n.localName === 'vl-s');
    const sid = el && Number(el.getAttribute('data-sid'));
    return sid ? article.sentence(sid) : null;
  };
  const elementOf = (s) => s.block.tr && s.block.tr.querySelector(`vl-s[data-sid="${s.sid}"]`);

  /* ----- Hộp soi câu ----- */
  const place = () => placeNear(open.box.el, open.anchor ? open.anchor.getBoundingClientRect() : { left: 16, top: 16, bottom: 16 }, { pin: true });

  function close() {
    if (open) open.box.el.remove();
    open = null;
    spoken = false;
  }

  function show(sentence) {
    close();
    hideFinder();
    const all = article.shown(), at = all.indexOf(sentence);
    const box = createSentenceBox({
      sentence, at, total: all.length,
      onGo: go,
      onSpeak() { send({ type: 'speakSentence', en: sentence.en, slow: spoken }); spoken = true; },
      onSave: (pair) => send({ type: 'addWord', en: pair.en, vi: pair.vi })
    });
    open = { sentence, box, anchor: elementOf(sentence) };
    host.show(box.el);
    analyze(sentence);
  }

  function go(step) {
    const all = article.shown(), next = all[all.indexOf(open.sentence) + step];
    if (all.includes(open.sentence) && next) show(next);
  }

  /** Vẽ kết quả phân tích đang có của câu đang mở */
  function paint() {
    const { sentence, box } = open, a = analyses.get(sentence.sid);
    if (a.state === 'done') box.showAnalysis(a.data);
    else if (a.state === 'error') box.showError(a.error, () => { analyses.delete(sentence.sid); analyze(sentence); });
    else box.showLoading();
    place();
  }

  async function analyze(sentence) {
    const known = analyses.get(sentence.sid);
    const entry = known || { state: 'loading' };
    analyses.set(sentence.sid, entry);
    paint();
    if (known) return;
    const r = await send({ type: 'aiAnalyzeSentence', en: sentence.en, vi: sentence.vi || '' });
    if (r && r.ok) Object.assign(entry, { state: 'done', data: r });
    else Object.assign(entry, { state: 'error', error: (r && r.error) || 'Không phân tích được câu.' });
    if (alive && open && open.sentence === sentence) paint();
  }

  /* ----- Nút 🔍 cho câu trong link (bấm vào câu thì vẫn mở link) ----- */
  function hideFinder() {
    clearTimeout(hideTimer);
    if (finder) finder.remove();
    finder = null;
  }
  const keepFinder = () => clearTimeout(hideTimer);
  function hideFinderSoon() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hideFinder, HIDE_MS);
  }
  function showFinder(sentence) {
    hideFinder();
    const el = elementOf(sentence);
    if (!el) return;
    finder = h('button', {
      class: 'vl-pt-search', type: 'button', title: 'Soi câu',
      onmouseenter: keepFinder, onmouseleave: hideFinderSoon,
      onclick(e) { e.preventDefault(); show(sentence); }
    }, '🔍');
    host.show(finder);
    const r = el.getBoundingClientRect(), w = finder.offsetWidth, hgt = finder.offsetHeight;
    finder.style.left = `${clamp(r.right + 2, window.innerWidth - w - 4)}px`;
    finder.style.top = `${clamp(r.top + r.height / 2 - hgt / 2, window.innerHeight - hgt - 4)}px`;
  }

  /* ----- Sự kiện trên trang ----- */
  function onKey(e) {
    if (!open || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || isTyping(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    go(e.key === 'ArrowLeft' ? -1 : 1);
  }
  const onPointer = (e) => { if (open && !host.hasEvent(e)) close(); };
  /** Hộp bám theo câu khi cuộn; câu trôi khỏi màn hình thì đóng */
  function onScroll() {
    if (!open || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!open) return;
      const r = open.anchor && open.anchor.isConnected && open.anchor.getBoundingClientRect();
      if (!r || r.bottom < 0 || r.top > window.innerHeight) close();
      else place();
    });
  }
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('pointerdown', onPointer, true);
  window.addEventListener('scroll', onScroll, true);
  window.addEventListener('resize', onScroll);

  return {
    get isOpen() { return !!open; },
    close,
    /** Gắn vào bản dịch vừa vẽ */
    attach(tr, inLink) {
      if (inLink) {
        tr.addEventListener('mouseover', (e) => { const s = sentenceAt(e); if (s) showFinder(s); });
        tr.addEventListener('mouseout', (e) => { if (!host.contains(e.relatedTarget)) hideFinderSoon(); });
        return;
      }
      // Trang không được coi đây là cú bấm của nó (vd mở bài khi bấm vào thẻ); bôi đen vẫn dùng được
      for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup']) tr.addEventListener(type, (e) => e.stopPropagation());
      tr.addEventListener('click', (e) => {
        const s = sentenceAt(e);
        if (!s || hasSelection()) return;
        e.preventDefault();
        e.stopPropagation();
        show(s);
      });
    },
    destroy() {
      alive = false;
      close();
      hideFinder();
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    }
  };
}

/* Các khối chữ đang theo dõi trên trang và câu trong từng khối.
   Khối: { id, el, text, hash, sentences, tr (phần tử bản dịch), pending (chưa xong), fontSize, edits, replaced }
   Câu:  { sid, en, vi, state: idle | queued | flight | done | fail | gone, retry, block } */

import { splitSentences } from '../../core/page/sentences.js';
import { hashText } from '../../core/util/text.js';
import { blockText } from './blocks.js';

export const settled = (s) => s.state === 'done' || s.state === 'fail';

export function createArticle({ rule, maxBlocks }) {
  const blocks = new Map();
  let nextBlock = 1, nextSentence = 1;

  function setText(b, text) {
    for (const s of b.sentences) s.state = 'gone'; // kết quả đang trên đường về của câu cũ sẽ bị bỏ
    b.text = text;
    b.hash = hashText(text);
    b.sentences = (splitSentences(text) || []).map((t) => String(t).trim()).filter(Boolean)
      .map((en) => ({ sid: nextSentence++, en, vi: '', state: 'idle', retry: 0, block: b }));
  }

  return {
    rule,
    get size() { return blocks.size; },
    get full() { return blocks.size >= maxBlocks; },
    all: () => [...blocks.values()],
    /** Chữ gốc của phần tử, không tính bản dịch đã chèn */
    textOf: (el) => blockText(el, rule) || '',
    hashOf: hashText,
    setText,

    add(el) {
      if (!el || el.nodeType !== 1 || blocks.size >= maxBlocks || el.hasAttribute('data-vl-pt')) return null;
      const b = { id: nextBlock, el, sentences: [], tr: null, pending: true, fontSize: '', edits: 0, replaced: [] };
      setText(b, blockText(el, rule) || '');
      if (!b.sentences.length) return null;
      nextBlock++;
      blocks.set(b.id, b);
      el.setAttribute('data-vl-pt', String(b.id));
      el.setAttribute('data-vl-pending', '');
      return b;
    },
    drop(b) {
      for (const s of b.sentences) s.state = 'gone';
      blocks.delete(b.id);
    },
    /** Khối chứa phần tử (kể cả khi sự kiện đi qua shadow root) */
    fromPath: (path) => {
      const el = path.find((n) => n && n.nodeType === 1 && n.hasAttribute('data-vl-pt'));
      return (el && blocks.get(Number(el.getAttribute('data-vl-pt')))) || null;
    },
    fromNode: (n) => {
      const el = n && n.nodeType === 1 ? n.closest('[data-vl-pt]') : null;
      return (el && blocks.get(Number(el.getAttribute('data-vl-pt')))) || null;
    },
    sentence: (sid) => [...blocks.values()].flatMap((b) => b.sentences).find((s) => s.sid === sid) || null,
    /** Các câu đã hiện bản dịch, theo thứ tự trên trang */
    shown: () => [...blocks.values()].filter((b) => !b.pending && b.tr && b.el.isConnected).flatMap((b) => b.sentences.filter(settled))
  };
}

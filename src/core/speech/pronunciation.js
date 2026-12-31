/* Phiên âm và âm thanh từ từ điển miễn phí, có lưu lại */

import { createQueue } from '../util/queue.js';
import { wordKey } from '../util/text.js';

const DICT_API = 'https://api.dictionaryapi.dev/api/v2/entries/en/';
const PRON_RETRY_MS = 7 * 24 * 3600 * 1000;

/** Lấy phiên âm + link audio theo giọng đang chọn từ bản ghi trong pronCache */
export function pronFor(p, accent) {
  if (!p || !p.found) return { ipa: '', audio: '' };
  return accent === 'uk'
    ? { ipa: p.ipaUK || p.ipaUS || '', audio: p.audioUK || p.audioUS || '' }
    : { ipa: p.ipaUS || p.ipaUK || '', audio: p.audioUS || p.audioUK || '' };
}

/** Phiên âm để hiện: tự nhập > từ điển > AI gợi ý. entry: mục của từ trong bộ nhớ phiên âm */
export const shownIpa = (word, entry, accent) => (word && word.ipaCustom) || pronFor(entry, accent).ipa || (word && word.ipaAI) || '';

const wrapIpa = (t) => {
  t = String(t || '').trim();
  if (!t) return '';
  return /^[/[]/.test(t) ? t : `/${t}/`;
};

/** Câu trả lời của từ điển -> { ipaUS, ipaUK, audioUS, audioUK } */
function readEntry(data) {
  const phonetics = data.flatMap((e) => (Array.isArray(e.phonetics) ? e.phonetics : []));
  const fallback = (data.find((e) => e.phonetic) || {}).phonetic || (phonetics.find((p) => p.text) || {}).text || '';
  const pick = (re) => phonetics.find((p) => p.audio && re.test(p.audio));
  const us = pick(/-us\.mp3(\?|$)/i);
  const uk = pick(/-uk\.mp3(\?|$)/i);
  const any = phonetics.find((p) => p.audio);
  const fix = (u) => (u && u.startsWith('//') ? 'https:' + u : u || '');
  return {
    found: true,
    fetchedAt: Date.now(),
    ipaUS: wrapIpa((us && us.text) || fallback),
    ipaUK: wrapIpa((uk && uk.text) || fallback),
    audioUS: fix((us || any || {}).audio),
    audioUK: fix((uk || any || {}).audio)
  };
}

export function createPronunciation({ storage, http, words, dictApi = DICT_API }) {
  const serial = createQueue();
  const inflight = new Map();
  const readCache = async () => (await storage.get('pronCache')).pronCache || {};

  async function fetchEntry(k) {
    let res;
    try {
      res = await http(dictApi + encodeURIComponent(k), {}, 10000);
    } catch (e) {
      return null;
    }
    if (res.status === 404) return { found: false, fetchedAt: Date.now() };
    if (!res.ok) return null;
    let data;
    try { data = await res.json(); } catch (e) { return null; }
    if (!Array.isArray(data) || !data.length) return { found: false, fetchedAt: Date.now() };
    return readEntry(data);
  }

  async function lookup(en) {
    const k = wordKey(en);
    if (!k) return null;
    const c = (await readCache())[k];
    if (c && (c.found || Date.now() - c.fetchedAt < PRON_RETRY_MS)) return c;
    if (inflight.has(k)) return inflight.get(k);

    const p = fetchEntry(k).then(async (r) => {
      if (!r) return c || null;
      await serial(async () => {
        const pc = await readCache();
        pc[k] = r;
        await storage.set({ pronCache: pc });
      }).catch(() => {});
      return r;
    }).finally(() => inflight.delete(k));
    inflight.set(k, p);
    return p;
  }

  let running = false, again = false;
  /** Tra dần phiên âm cho các từ chưa có, mỗi từ cách nhau một chút để không dồn dập */
  async function backfill() {
    if (running) { again = true; return; }
    running = true;
    try {
      const tried = new Set();
      do {
        again = false;
        const [list, cache] = [await words.list(), await readCache()];
        const todo = [...new Set(list.map((w) => wordKey(w.en)))]
          .filter((k) => k && !cache[k] && !tried.has(k)).slice(0, 300);
        for (const k of todo) {
          tried.add(k);
          await lookup(k);
          await new Promise((r) => setTimeout(r, 250));
        }
      } while (again);
    } finally {
      running = false;
    }
  }

  return { lookup, backfill };
}

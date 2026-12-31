import { createQueue } from '../util/queue.js';
import { shuffle } from '../util/random.js';
import { dealDeck } from './deck.js';
import { prepareMode, usableModes } from './modes.js';

/** Lịch hỏi và câu hỏi đang chờ. Các bước chạy lần lượt để nhiều tab trả lời cùng lúc không đè nhau. */
export function createQuiz({ storage, settings, secrets, words, learner }) {
  const serial = createQueue();
  const pending = async () => (await storage.get('pendingQuiz')).pendingQuiz || null;
  const setPending = (pendingQuiz) => storage.set({ pendingQuiz });

  /** Hẹn câu hỏi kế, ngẫu nhiên trong khoảng người dùng đặt */
  async function schedule() {
    const s = await settings.get();
    const min = Math.max(1, Number(s.minMinutes) || 10);
    const max = Math.max(min, Number(s.maxMinutes) || min);
    await storage.set({ nextQuizAt: Date.now() + (min + Math.random() * (max - min)) * 60000 });
  }

  /** Chọn từ và kiểu câu hỏi; forced: thử đúng một kiểu, lấy từ đầu tiên hỏi được kiểu đó */
  async function choose(deck, rest, all, forced) {
    const s = await settings.get();
    const caps = await secrets.refreshCaps();
    const ctx = (w) => ({ w, words: all, caps, learner });
    if (forced) {
      for (const w of [...deck, ...rest]) {
        if (!usableModes({ [forced]: true }, ctx(w)).length) continue;
        const question = await prepareMode(forced, ctx(w));
        if (question) return { w, question };
      }
      return null;
    }
    const w = deck[0];
    for (const id of shuffle(usableModes(s.modes, ctx(w)))) {
      const question = await prepareMode(id, ctx(w));
      if (question) return { w, question };
    }
    return { w, question: { mode: 'meaning' } };
  }

  async function start(forced) {
    if (await pending()) return { ok: true, already: true };
    const all = await words.list();
    const active = all.filter((w) => !w.learned);
    if (!active.length) {
      await schedule();
      return { ok: false, reason: 'empty' };
    }
    const { quizBag = [], lastQuizWord = null } = await storage.get(['quizBag', 'lastQuizWord']);
    const deck = dealDeck(quizBag, lastQuizWord, active);
    const rest = shuffle(active.filter((w) => !deck.includes(w)));
    const pick = await choose(deck, rest, all, forced);
    if (!pick) return { ok: false, reason: 'mode-unavailable' };

    const { w, question } = pick;
    await storage.set({ quizBag: deck.map((x) => x.id).filter((id) => id !== w.id), lastQuizWord: w.id });
    await words.mutate((list) => {
      const i = list.findIndex((x) => x.id === w.id);
      if (i < 0) return false;
      list[i] = { ...list[i], lastAsked: Date.now() };
      return true;
    });
    await setPending({ wordId: w.id, startedAt: Date.now(), attempts: 0, ...question });
    return { ok: true, mode: question.mode };
  }

  /** Sửa câu hỏi đang chờ nếu đúng là câu của từ này */
  async function change(wordId, fn) {
    const p = await pending();
    if (p && p.wordId === wordId) await setPending(fn(p));
  }

  return {
    start: (forced) => serial(() => start(forced)),

    /** Gọi đều đặn: tới giờ thì hỏi */
    tick: () => serial(async () => {
      const { nextQuizAt } = await storage.get('nextQuizAt');
      if ((await pending()) || !(await settings.get()).enabled) return;
      if (!nextQuizAt) await schedule();
      else if (Date.now() >= nextQuizAt) await start();
    }),

    /** Hẹn lại giờ hỏi nếu không có câu nào đang chờ. keep: đã hẹn rồi thì giữ nguyên */
    reschedule: ({ keep = false } = {}) => serial(async () => {
      if (await pending()) return;
      if (keep && (await storage.get('nextQuizAt')).nextQuizAt) return;
      await schedule();
    }),

    wrong: (wordId, reveal) => serial(async () => {
      await words.update(wordId, (w) => { w.wrong = (w.wrong || 0) + 1; w.streak = 0; });
      await change(wordId, (p) => ({ ...p, attempts: reveal ? Math.max((p.attempts || 0) + 1, 3) : (p.attempts || 0) + 1 }));
    }),

    correct: (wordId) => serial(async () => {
      const { autoLearnStreak } = await settings.get();
      let autoLearned = false;
      const word = await words.update(wordId, (w) => {
        w.correct = (w.correct || 0) + 1;
        w.streak = (w.streak || 0) + 1;
        if (autoLearnStreak > 0 && w.streak >= autoLearnStreak) { w.learned = true; autoLearned = true; }
      });
      return { word, autoLearned };
    }),

    finish: (wordId, markLearned) => serial(async () => {
      if (markLearned) await words.update(wordId, (w) => { w.learned = true; });
      await change(wordId, () => null);
      await schedule();
    }),

    /** Đổi sang gõ nghĩa (vd micro hỏng) — vẫn phải trả lời mới mở khóa */
    switchToMeaning: (wordId) => serial(() => change(wordId, (p) => ({ wordId: p.wordId, startedAt: p.startedAt, attempts: 0, mode: 'meaning' }))),

    /** Bỏ câu đang chờ (từ đã bị xoá) */
    skip: () => serial(async () => {
      await setPending(null);
      await schedule();
    })
  };
}

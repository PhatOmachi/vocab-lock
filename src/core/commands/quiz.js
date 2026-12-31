/* Lệnh từ màn hình khóa */
export const quizCommands = ({ quiz }) => ({
  quizNow: (m) => quiz.start(m.mode),
  async quizWrong(m) { await quiz.wrong(m.wordId, m.reveal); return { ok: true }; },
  quizCorrect: async (m) => ({ ok: true, ...(await quiz.correct(m.wordId)) }),
  async quizFinish(m) { await quiz.finish(m.wordId, m.markLearned); return { ok: true }; },
  async quizSwitch(m) { await quiz.switchToMeaning(m.wordId); return { ok: true }; },
  async quizSkip() { await quiz.skip(); return { ok: true }; },
  async settingsChanged() { await quiz.reschedule(); return { ok: true }; }
});

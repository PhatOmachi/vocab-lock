import { createAssistant } from './ai/assistant.js';
import { createAiClient } from './ai/client.js';
import { createSecretsStore } from './ai/secrets-store.js';
import { createSetup } from './ai/setup.js';
import { aiCommands, setupCommands } from './commands/ai.js';
import { dubCommands } from './commands/dub.js';
import { quizCommands } from './commands/quiz.js';
import { speechCommands } from './commands/speech.js';
import { wordCommands } from './commands/words.js';
import { createDubStore } from './dub/dub-store.js';
import { createDubTranslator } from './dub/dub-translate.js';
import { createHttp } from './net/http.js';
import { createQuiz } from './quiz/quiz.js';
import { createSettingsStore } from './settings/settings-store.js';
import { createDeepgram } from './speech/deepgram.js';
import { createListener } from './speech/listener.js';
import { createPronunciation } from './speech/pronunciation.js';
import { createSpeaker } from './speech/speaker.js';
import { createSttServer } from './speech/stt-server.js';
import { createTtsServer } from './speech/tts-server.js';
import { createLearner } from './translate/learner.js';
import { createGoogle } from './translate/machine/google.js';
import { createMicrosoft } from './translate/machine/microsoft.js';
import { createOcr } from './translate/ocr.js';
import { createPageTranslator } from './translate/page.js';
import { createQuickTranslator } from './translate/quick.js';
import { createSelectionTranslator } from './translate/selection.js';
import { createWordStore } from './words/word-store.js';

/**
 * Lõi của Vocab Lock, không biết mình đang chạy ở đâu. Mỗi nền tảng đưa vào:
 * @param {object} p
 * @param {Store} p.storage          lưu lâu dài
 * @param {Store} p.session          lưu tới khi đóng ứng dụng
 * @param {typeof fetch} p.fetch
 * @param {{play(url: string, rate: number): Promise<boolean>}} p.player
 * @param {{speak(text: string, o: {lang: string, rate: number}): Promise<boolean>}} p.voice   giọng đọc của máy
 * @param {{start(o): Promise<object>, stop(o): Promise<object>, cancel(): Promise<void>}} p.recorder
 * @param {{get(key): Promise<object|null>, put(key, audio): Promise<void>, clear(): Promise<void>}} [p.audioStore]
 * @param {(entry: object) => void} [p.log]
 *
 * @typedef {object} Store
 * @property {(keys: string|string[]) => Promise<object>} get
 * @property {(patch: object) => Promise<void>} set
 * @property {(keys: string|string[]) => Promise<void>} remove
 */
export function createApp({ storage, session, fetch, player, voice, recorder, audioStore, log }) {
  const http = createHttp(fetch);
  const settings = createSettingsStore(storage);
  const secrets = createSecretsStore(storage);

  const words = createWordStore(storage, { onAdded: () => pronunciation.backfill() });
  const pronunciation = createPronunciation({ storage, http, words });

  const ai = createAiClient({ fetch, http, session, settings, log });
  const ask = createAssistant({ ai, secrets });
  const learner = createLearner({ ask, settings });
  const translateSelection = createSelectionTranslator({ ask, settings });
  const page = createPageTranslator({ ask, settings });
  const readImage = createOcr({ ask });

  const microsoft = createMicrosoft({ http, secrets });
  const quick = createQuickTranslator({ ask, settings, secrets, machines: [microsoft, createGoogle({ fetch })] });

  const deepgram = createDeepgram({ http, secrets });
  const tts = createTtsServer({ http, secrets, audioStore });
  const stt = createSttServer({ http, secrets });
  const listener = createListener({ settings, secrets, deepgram, stt });
  const speaker = createSpeaker({ settings, pronunciation, deepgram, player, voice });

  const dubStore = createDubStore(storage);
  const translateDub = createDubTranslator({ ai, settings, secrets, store: dubStore });

  const quiz = createQuiz({ storage, settings, secrets, words, learner });
  const setup = createSetup({ secrets, ai, tts, stt, deepgram, microsoft, quick });

  const app = {
    settings, secrets, words, pronunciation, ai, learner, translateSelection, page, readImage, quick,
    deepgram, tts, listener, speaker, recorder, dubStore, translateDub, quiz, setup,

    /** Chuẩn bị dữ liệu lần đầu cài hoặc sau khi cập nhật */
    async install() {
      await settings.patch({});
      await words.init();
      await quiz.reschedule({ keep: true });
      await secrets.refreshCaps();
    }
  };
  /** Mọi việc giao diện nhờ được: tên lệnh -> (tin nhắn, ctx) => kết quả */
  app.commands = { ...wordCommands(app), ...quizCommands(app), ...speechCommands(app), ...aiCommands(app), ...setupCommands(app), ...dubCommands(app) };
  return app;
}

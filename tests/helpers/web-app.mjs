/* Mẫu ghép tối thiểu cho nền tảng mới: Vocab Lock trong một trang web thường, không extension, không chrome.
   Có hỏi theo lịch, màn hình khóa, chấm bài, lưu từ, phát âm. tests/port.test.mjs chạy đúng file này */

import { createApp } from '../../src/core/app.js';
import { createLocalClient } from '../../src/core/client.js';
import { createLockScreen } from '../../src/features/lock/lock-screen.js';
import lockCss from '../../src/features/lock/lock.css';
import { createSaveBox } from '../../src/features/save-word/save-box.js';
import { memoryStorage } from '../../src/platform/memory/storage.js';
import { createWebPlayer } from '../../src/platform/web/player.js';
import { createWebRecorder } from '../../src/platform/web/recorder.js';
import { createSession } from '../../src/ui/session.js';
import { createShadowHost } from '../../src/ui/shadow-host.js';
import { createSpeak } from '../../src/ui/speech.js';
import { createStage } from '../../src/ui/stage.js';
import tokensCss from '../../src/ui/tokens.css';
import widgetsCss from '../../src/ui/widgets.css';

/** Cổng `storage` bằng localStorage */
function localStore(key) {
  const store = memoryStorage(JSON.parse(localStorage.getItem(key) || '{}'));
  store.watch(async () => localStorage.setItem(key, JSON.stringify(await store.get(null))));
  return store;
}

/** Cổng `voice` bằng giọng đọc của trình duyệt */
const webVoice = {
  async speak(text, { lang, rate }) {
    const u = Object.assign(new SpeechSynthesisUtterance(text), { lang, rate });
    speechSynthesis.speak(u);
    return true;
  }
};

export async function startWebApp() {
  // 1. Lõi + những gì trình duyệt cho sẵn
  const storage = localStore('vocab-lock');
  const app = createApp({
    storage, session: memoryStorage(), fetch: (...a) => fetch(...a),
    player: createWebPlayer(), recorder: createWebRecorder(), voice: webVoice
  });
  const client = createLocalClient(app, storage);

  // 2. Giao diện
  const stage = createStage(), session = createSession(client);
  const host = createShadowHost({ css: tokensCss + widgetsCss + lockCss, onTop: () => stage.locked });
  const ctx = { client, send: client.send, session, stage, host, speak: createSpeak(client.send) };
  const lock = createLockScreen(ctx), saveBox = createSaveBox(ctx);

  // 3. Có câu hỏi chờ thì khóa, hết thì mở
  async function sync() {
    const { pendingQuiz, words } = await session.refresh();
    const word = pendingQuiz && words.find((w) => w.id === pendingQuiz.wordId);
    if (!word) lock.hide();
    else if (!lock.isDone(word.id)) lock.show(pendingQuiz, word);
  }
  storage.watch(sync);
  await app.install();
  await sync();
  const timer = setInterval(() => app.quiz.tick(), 30000);
  return { client, host, saveBox, stop: () => clearInterval(timer) };
}

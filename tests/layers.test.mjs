/* Ranh giới giữa các lớp (eslint.config.js): src/ đang sạch, và luật thật sự bắt được khi có người vượt rào */
import assert from 'node:assert';
import test from 'node:test';
import { ESLint } from 'eslint';

const cwd = new URL('..', import.meta.url).pathname;
const eslint = new ESLint({ cwd });

test('src/ không vi phạm', async () => {
  const bad = (await eslint.lintFiles(['src'])).flatMap((f) => f.messages.map((m) => `${f.filePath.slice(cwd.length)}:${m.line} ${m.message}`));
  assert.deepStrictEqual(bad, []);
});

const CASES = [
  ['lõi gọi chrome', 'src/core/x.js', 'chrome.storage.local.get();'],
  ['lõi đụng trang web', 'src/core/x.js', 'document.title = "";'],
  ['lõi tự gọi mạng', 'src/core/x.js', 'fetch("/");'],
  ['lõi dùng giao diện', 'src/core/quiz/x.js', 'import { h } from "../../ui/dom.js"; h();'],
  ['tính năng gọi chrome', 'src/features/lock/x.js', 'chrome.runtime.sendMessage({});'],
  ['tính năng dùng nền tảng', 'src/features/lock/x.js', 'import { chromeStorage } from "../../platform/chrome/storage.js"; chromeStorage();'],
  ['giao diện chung dùng tính năng', 'src/ui/x.js', 'import { createPopup } from "../features/popup/popup.js"; createPopup();'],
  ['nền tảng web gọi chrome', 'src/platform/web/x.js', 'chrome.runtime.getURL("");']
];
for (const [name, filePath, code] of CASES) {
  test(`bắt được: ${name}`, async () => {
    const [r] = await eslint.lintText(code + '\n', { filePath: cwd + filePath });
    assert.ok(r.messages.some((m) => ['no-undef', 'no-restricted-imports'].includes(m.ruleId)), JSON.stringify(r.messages));
  });
}

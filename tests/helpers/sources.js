/* Đóng gói từng phần của src/ thành một đoạn script để test chạy trong vm với chrome / fetch giả.
   Tên biến toàn cục (VL, VLPT, VLDUB…) là tên gọi tắt dùng trong test. */
const path = require('path');
const { buildSync } = require('esbuild');

const ROOT = path.resolve(__dirname, '../..');
const PARTS = {
  common: `
    export * from './src/core/settings/defaults.js';
    export * from './src/core/ai/presets.js';
    export * from './src/core/ai/config.js';
    export * from './src/core/words/word.js';
    export * from './src/core/words/table.js';`,
  page: `
    export * from './src/core/page/sentences.js';
    export * from './src/core/translate/partial.js';
    export { hashText } from './src/core/util/text.js';`,
  dub: `
    export * from './src/core/dub/transcript.js';
    export * from './src/core/dub/caption-lines.js';
    export * from './src/core/dub/speech-plan.js';`,
  audio: `
    export * from './src/core/dub/audio.js';
    export { bufToB64 as toB64, b64ToBytes as fromB64 } from './src/core/util/bytes.js';`,
  pageDom: `
    export * from './src/core/page/sentences.js';
    export * from './src/core/translate/partial.js';
    export { hashText } from './src/core/util/text.js';
    export * from './src/core/page/site-rules.js';
    export * from './src/features/page-translate/main-content.js';
    export * from './src/features/page-translate/blocks.js';
    export * from './src/features/page-translate/selector.js';`,
  background: `
    import { app } from './src/entries/background.js';
    import { togglePageTranslate } from './src/platform/chrome/tabs.js';
    Object.assign(globalThis, {
      handlers: app.commands, llmCall: app.ai.complete, translateBatchAI: app.page.batch,
      quickMeaningAI: app.quick.byAi, ocrAI: app.readImage, startPageTranslate: togglePageTranslate
    });`
};
const cache = {};

/** Mã nguồn của một phần; globalName: gán các export vào biến toàn cục này */
exports.source = (part, globalName) => (cache[part] ||= buildSync({
  stdin: { contents: PARTS[part], resolveDir: ROOT, sourcefile: part + '.js' },
  absWorkingDir: ROOT, bundle: true, write: false, format: 'iife', globalName, charset: 'utf8', target: 'es2022', loader: { '.css': 'text' }
}).outputFiles[0].text);

/** Các export của một phần thuần, dùng ngay trong Node */
exports.load = (part) => new Function(`${exports.source(part, 'out')}\nreturn out;`)();

/** VL + VLPT + service worker, như lúc chạy thật */
exports.backend = () => [exports.source('common', 'VL'), exports.source('page', 'VLPT'), exports.source('background')].join('\n;\n');

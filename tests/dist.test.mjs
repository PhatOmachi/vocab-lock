/* dist/ là thứ người dùng chạy thật: phải đúng bằng bản đóng gói từ src/, và manifest / HTML phải trỏ tới file có thật */
import assert from 'node:assert';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { build } from 'esbuild';
import { options } from '../scripts/build.mjs';

const root = new URL('..', import.meta.url).pathname;
const read = (f) => readFileSync(root + f, 'utf8');

test('dist/ khớp src/ (sửa src xong phải chạy "npm run build")', async () => {
  const { outputFiles } = await build({ ...options, write: false, logLevel: 'silent' });
  const fresh = Object.fromEntries(outputFiles.map((f) => [path.basename(f.path), f.text]));
  assert.deepStrictEqual(readdirSync(root + 'dist').sort(), Object.keys(fresh).sort());
  for (const [name, text] of Object.entries(fresh)) assert.ok(read('dist/' + name) === text, `dist/${name} đã cũ`);
});

test('manifest và các trang HTML chỉ trỏ tới file có thật', () => {
  const m = JSON.parse(read('manifest.json')), pages = [m.action.default_popup, m.options_ui.page, 'offscreen.html'];
  const files = [m.background.service_worker, ...m.content_scripts.flatMap((c) => c.js), ...Object.values(m.icons), ...pages,
    ...pages.flatMap((p) => [...read(p).matchAll(/(?:src|href)="([^"#:]+)"/g)].map((x) => x[1]))];
  assert.ok(files.length > 12);
  for (const f of files) assert.ok(existsSync(root + f), f);
});

test('file nạp lúc chạy cũng có trong dist/', () => {
  const used = [...read('src/platform/chrome/tabs.js').matchAll(/'(dist\/[\w-]+\.js)'/g)].map((x) => x[1]);
  assert.ok(used.length >= 2);
  for (const f of used) assert.ok(existsSync(root + f), f);
});

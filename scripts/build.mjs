/* Đóng gói src/ thành dist/. Chạy một lần: npm run build. Tự đóng gói lại khi sửa: npm run dev */
import * as esbuild from 'esbuild';
import { readdirSync, rmSync } from 'node:fs';

const root = new URL('..', import.meta.url).pathname;

export const options = {
  absWorkingDir: root,
  // Mỗi file trong src/entries là một file chạy riêng của extension
  entryPoints: readdirSync(root + 'src/entries').filter((f) => f.endsWith('.js')).map((f) => 'src/entries/' + f),
  outdir: 'dist',
  bundle: true,
  format: 'iife',
  target: 'chrome111',
  charset: 'utf8',
  loader: { '.css': 'text' },
  banner: { js: '/* File sinh ra từ src/ bằng "npm run build" — đừng sửa trực tiếp */' },
  logLevel: 'info'
};

if (import.meta.url === `file://${process.argv[1]}`) {
  rmSync(root + 'dist', { recursive: true, force: true });
  if (process.argv.includes('--watch')) await (await esbuild.context(options)).watch();
  else await esbuild.build(options);
}

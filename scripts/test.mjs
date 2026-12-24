/* Chạy mọi file test, mỗi file một tiến trình, vài file cùng lúc. npm test -- dub: chỉ chạy file có chữ "dub" trong tên */
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';

const TIMEOUT = 180000;
const dir = new URL('../tests/', import.meta.url).pathname;
const only = process.argv[2] || '';
const files = readdirSync(dir).filter((f) => /(\.test|_smoke)\.m?js$/.test(f) && f.includes(only));

const run = (file) => new Promise((resolve) => {
  const t0 = Date.now();
  const p = spawn(process.execPath, [dir + file], { timeout: TIMEOUT });
  let out = '';
  for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { out += d; });
  p.on('close', (code) => {
    console.log(`${code === 0 ? 'ĐẠT ' : 'HỎNG'}  ${file}  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    if (code !== 0) console.log(out.split('\n').map((l) => '      ' + l).join('\n'));
    resolve(code === 0);
  });
});

const queue = [...files], results = [];
const worker = async () => { while (queue.length) results.push(await run(queue.shift())); };
await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, worker));
const failed = results.filter((ok) => !ok).length;
console.log(failed ? `${failed}/${files.length} file hỏng` : `Cả ${files.length} file đều đạt`);
process.exit(failed ? 1 : 0);

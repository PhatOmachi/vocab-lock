/* Chạy mọi file test, mỗi file một tiến trình. npm test -- dub: chỉ chạy file có chữ "dub" trong tên */
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

const dir = new URL('../tests/', import.meta.url).pathname;
const only = process.argv[2] || '';
const files = readdirSync(dir).filter((f) => /(\.test|_smoke)\.m?js$/.test(f) && f.includes(only));
let failed = 0;
for (const f of files) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [dir + f], { encoding: 'utf8', timeout: 180000 });
  const ok = r.status === 0;
  console.log(`${ok ? 'ĐẠT ' : 'HỎNG'}  ${f}  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  if (!ok) { failed++; console.log((r.stdout + r.stderr).split('\n').map((l) => '      ' + l).join('\n')); }
}
console.log(failed ? `${failed}/${files.length} file hỏng` : `Cả ${files.length} file đều đạt`);
process.exit(failed ? 1 : 0);

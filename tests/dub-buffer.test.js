/* Thuyết minh bằng máy chủ TTS chậm: phải tạo dự trữ rồi đọc liền mạch, không dừng sau mỗi câu */
const assert = require('assert'), { skip } = require('./helpers/fixtures');
if (skip) { console.log('BỎ QUA:', skip); process.exit(0); }
const { sim } = require('./dub-sim.js');
const big = (r) => r.holds.filter((h) => h.ms > 600);
(async () => {
  let bad = 0;
  const t = async (name, fn) => { try { console.log('ok  ', name, await fn() || ''); } catch (e) { bad++; console.log('LỖI ', name, '-', e.message.split('\n')[0]); } };
  const show = (r) => JSON.stringify(big(r).map((h) => `${h.at}s:${(h.ms / 1000).toFixed(1)}s`)) + ` Edge ${r.edge}, máy chủ ${r.clips}`;
  for (const edge of [true, false]) {
    const e = edge ? 'có Edge' : 'không Edge';
    await t(`máy chủ nhanh 0.45, ${e}: vào nhanh, không dừng giữa chừng`, async () => { const r = await sim({ rtf: 0.45, edge }); assert.ok(big(r).length <= 1 && big(r)[0].ms < 9000 && r.edge === 0, show(r)); return show(r); });
    await t(`tốc độ thật 1.1, ${e}: 4 phút dừng tối đa 2 lần, đúng một giọng`, async () => { const r = await sim({ rtf: 1.12, edge }); assert.ok(big(r).length <= 2 && r.edge === 0 && r.clips >= 30, show(r)); return show(r); });
    await t(`chậm 1.5, ${e}: mỗi lần đọc liền ít nhất 20 giây`, async () => { const r = await sim({ rtf: 1.5, edge }), b = big(r); for (let i = 1; i < b.length; i++) assert.ok(b[i].at - b[i - 1].at > 20, show(r)); assert.ok(r.edge === 0 && r.clips >= 30, show(r)); return show(r); });
    await t(`rất chậm 2.2, ${e}: vẫn đọc, không im luôn`, async () => { const r = await sim({ rtf: 2.2, edge }); assert.ok(r.clips >= 28, show(r)); return show(r); });
    await t(`tua giữa chừng, ${e}`, async () => { const r = await sim({ rtf: 1.12, edge, seekAt: 40, seekTo: 150 }); assert.ok(big(r).length <= 3 && r.edge === 0, show(r)); return show(r); });
    await t(`người xem bấm phát lúc đang chờ, ${e}: không bị giữ lại ngay, sau đó vẫn đọc`, async () => { const r = await sim({ rtf: 1.12, edge, playAt: 1500 }); assert.ok(r.clips >= 15, show(r)); const i = r.holds.findIndex((h) => h.ms > 1400); assert.ok(!r.holds[i + 1] || r.holds[i + 1].at - r.holds[i].at > 5, show(r)); return show(r); });
  }
  await t('máy chủ lỗi mạng hẳn: giọng Edge đọc thay', async () => { const r = await sim({ rtf: 1, edge: true, fail: () => ({ ok: false, code: 'network', error: 'x' }) }); assert.ok(r.edge >= 28, show(r)); return show(r); });
  await t('máy chủ treo: Edge đọc thay, chờ một lần dưới 20 giây', async () => { const r = await sim({ rtf: 60, edge: true }); assert.ok(r.edge >= 28 && big(r).filter((h) => h.ms > 5000).length <= 1 && Math.max(...r.holds.map((h) => h.ms)) < 20000, show(r)); return show(r); });
  await t('máy chủ treo, không có Edge: phát tiếng gốc, không đứng hình mãi', async () => { const r = await sim({ rtf: 60, edge: false }); assert.ok(r.reached >= 240 && r.wall < 300, show(r) + ' ' + r.wall); return show(r); });
  process.exit(bad ? 1 : 0);
})();

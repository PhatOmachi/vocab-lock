/* Thuyết minh trên YouTube Shorts: clip tự lặp, lướt sang clip khác */
const assert = require('assert'), { skip } = require('./helpers/fixtures');
if (skip) { console.log('BỎ QUA:', skip); process.exit(0); }
const { sim } = require('./dub-sim.js');
const EDGE = { dubVoice: 'edge-female' };
(async () => {
  let bad = 0;
  const t = async (name, fn) => { try { console.log('ok  ', name, await fn() || ''); } catch (e) { bad++; console.log('LỖI ', name, '-', e.message.split('\n')[0]); } };
  for (const loop of [25, 31, 38, 45, 52]) {
    await t(`clip ${loop} giây lặp lại: đọc hết câu cuối rồi mới lặp, không gọi AI thêm`, async () => {
      const r = await sim({ shorts: true, loop, settings: EDGE }), ids = r.asks.flatMap((a) => a[1].split(','));
      const info = JSON.stringify({ loops: r.loops, cut: r.cutAtLoop, edge: r.edge, asks: r.asks.length });
      assert.equal(r.loops, 2, info);
      assert.equal(r.cutAtLoop, 0, 'câu cuối bị cắt ' + info);
      assert.equal(new Set(ids).size, ids.length, 'dịch lại câu đã có ' + info);
      assert.equal(r.edge, ids.length * 2 + 1, 'hai vòng đủ mọi câu, cộng câu đầu của vòng ba ' + info);
      assert.equal(r.short, true, 'lõi phải biết đây là Shorts để lưu riêng');
      return info;
    });
  }
  await t('lướt đi lúc đang đọc: trả âm lượng, tốc độ; clip mới không tự chạy', async () => {
    const r = await sim({ shorts: true, loop: 45, leaveAt: 12000, settings: EDGE });
    assert.ok(r.left && r.left.edge > 0, 'chưa đọc câu nào trước khi lướt');
    assert.deepEqual([r.left.vol, r.left.rate], [1, 1]);
    assert.deepEqual([r.asks.length, r.edge], [r.left.asks, r.left.edge], 'sau khi lướt không gọi AI, không đọc');
  });
  await t('video thường không bị coi là Shorts', async () => { const r = await sim({ sec: 20, settings: EDGE }); assert.equal(r.short, false); });
  process.exit(bad ? 1 : 0);
})();

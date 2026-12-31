/* Mọi kho lưu đưa vào lõi phải cư xử như nhau. Port sang nơi khác: thêm kho mới vào STORES */
import assert from 'node:assert';
import test from 'node:test';
import { chromeStorage } from '../src/platform/chrome/storage.js';
import { memoryStorage } from '../src/platform/memory/storage.js';

/** chrome.storage giả, đủ cho chromeStorage */
function fakeChrome() {
  const data = {}, listeners = new Set(), copy = (v) => JSON.parse(JSON.stringify(v));
  const pick = (keys) => Object.fromEntries((keys == null ? Object.keys(data) : [].concat(keys)).filter((k) => k in data).map((k) => [k, copy(data[k])]));
  const emit = (changes) => { for (const fn of listeners) fn(changes, 'local'); };
  return { storage: {
    local: {
      get: async (keys) => pick(keys),
      async set(patch) { const c = {}; for (const [k, v] of Object.entries(copy(patch))) { c[k] = { oldValue: data[k], newValue: v }; data[k] = v; } emit(c); },
      async remove(keys) { const c = {}; for (const k of [].concat(keys)) if (k in data) { c[k] = { oldValue: data[k] }; delete data[k]; } emit(c); }
    },
    onChanged: { addListener: (fn) => listeners.add(fn), removeListener: (fn) => listeners.delete(fn) }
  } };
}

const STORES = {
  memory: () => memoryStorage(),
  chrome: () => { globalThis.chrome = fakeChrome(); return chromeStorage('local'); }
};

for (const [name, create] of Object.entries(STORES)) {
  test(`${name}: đọc, ghi, xoá`, async () => {
    const s = create();
    assert.deepStrictEqual(await s.get('a'), {}, 'khoá chưa có thì không xuất hiện');
    await s.set({ a: 1, b: [1, 2], c: { x: null } });
    assert.deepStrictEqual(await s.get('a'), { a: 1 });
    assert.deepStrictEqual(await s.get(['b', 'c', 'zzz']), { b: [1, 2], c: { x: null } });
    await s.remove(['a', 'zzz']);
    assert.deepStrictEqual(await s.get(['a', 'b']), { b: [1, 2] });
  });
  test(`${name}: dữ liệu lấy ra là bản sao`, async () => {
    const s = create(), mine = { list: [1] };
    await s.set({ k: mine });
    mine.list.push(2);
    (await s.get('k')).k.list.push(3);
    assert.deepStrictEqual(await s.get('k'), { k: { list: [1] } });
  });
  test(`${name}: báo khi đổi, thôi nghe thì im`, async () => {
    const s = create(), seen = [];
    const stop = s.watch((c) => seen.push(c));
    await s.set({ a: 1 });
    await s.set({ a: 2 });
    await s.remove('a');
    stop();
    await s.set({ a: 3 });
    assert.deepStrictEqual(seen.map((c) => [c.a.oldValue, c.a.newValue]), [[undefined, 1], [1, 2], [2, undefined]]);
  });
}

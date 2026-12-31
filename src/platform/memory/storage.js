/** Kho lưu trong bộ nhớ, cùng hình dạng với chromeStorage — dùng cho test và làm mẫu khi port sang nơi khác */
export function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(structuredClone(initial)));
  const watchers = new Set();
  const list = (keys) => (keys == null ? [...data.keys()] : [].concat(keys));
  const emit = (changes) => { if (Object.keys(changes).length) for (const fn of [...watchers]) fn(changes); };
  return {
    async get(keys) {
      return structuredClone(Object.fromEntries(list(keys).filter((k) => data.has(k)).map((k) => [k, data.get(k)])));
    },
    async set(patch) {
      const changes = {};
      for (const [k, v] of Object.entries(structuredClone(patch))) {
        changes[k] = { oldValue: data.get(k), newValue: v };
        data.set(k, v);
      }
      emit(changes);
    },
    async remove(keys) {
      const changes = {};
      for (const k of list(keys)) if (data.has(k)) { changes[k] = { oldValue: data.get(k) }; data.delete(k); }
      emit(changes);
    },
    watch(fn) {
      watchers.add(fn);
      return () => watchers.delete(fn);
    }
  };
}

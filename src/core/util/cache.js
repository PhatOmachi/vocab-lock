/** Bỏ phần tử cũ nhất khi cache vượt quá giới hạn */
export function cacheSet(map, k, v, max) {
  map.set(k, v);
  while (map.size > max) map.delete(map.keys().next().value);
}

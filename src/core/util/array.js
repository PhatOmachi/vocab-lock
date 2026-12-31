/** null -> [], một giá trị -> [giá trị], mảng thì giữ nguyên */
export function toArray(v) {
  if (v == null) return [];
  return Array.isArray(v) ? v : [v];
}

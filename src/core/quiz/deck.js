/* ---------- Chọn từ kiểu "xáo bài theo vòng" ----------
   Mỗi vòng hỏi đủ mọi từ đang học, mỗi từ đúng 1 lần, rồi mới xáo lại vòng mới.
   Từ hay sai được xếp lên đầu vòng nhiều hơn, nhưng không bị hỏi lặp lại trong cùng vòng,
   và không bao giờ hỏi 1 từ 2 lần liền (trừ khi chỉ còn đúng 1 từ). */

/** Độ khó 0.5–3: tỉ lệ đúng càng thấp càng khó; đang đúng liên tiếp thì giảm bớt */
function difficulty(w) {
  const c = w.correct || 0, x = w.wrong || 0;
  if (!w.lastAsked && !c && !x) return 1.5; // từ mới
  const acc = (c + 1) / (c + x + 2);        // tỉ lệ đúng đã làm mượt
  const d = Math.min(3, Math.max(0.5, (1 - acc) * 3 + 0.5));
  return d / (1 + Math.min(w.streak || 0, 5) * 0.2);
}

/** Xáo có trọng số: từ khó có xu hướng đứng đầu, nhưng vẫn ngẫu nhiên (trọng số được làm dịu để vòng nào cũng khác nhau) */
function weightedOrder(list) {
  return list
    .map((w) => ({ id: w.id, k: Math.pow(Math.random(), 1 / (0.6 + difficulty(w) * 0.35)) }))
    .sort((a, b) => b.k - a.k)
    .map((x) => x.id);
}

/**
 * Bộ từ sẽ hỏi trong vòng hiện tại.
 * bag: id còn lại của vòng; last: từ vừa hỏi; active: các từ đang học
 */
export function dealDeck(bag, last, active) {
  const byId = new Map(active.map((w) => [w.id, w]));
  // Bỏ từ đã thuộc / đã xóa khỏi vòng
  bag = bag.filter((id) => byId.has(id));
  if (!bag.length) {
    // Hết vòng -> xáo vòng mới gồm mọi từ đang học; tránh mở đầu bằng đúng từ vừa hỏi
    bag = weightedOrder(active);
    if (bag.length > 1 && bag[0] === last) bag.push(bag.shift());
  } else {
    // Từ mới thêm giữa vòng (chưa hỏi lần nào) -> chen vào vòng hiện tại
    const inBag = new Set(bag);
    for (const w of active) {
      if (!w.lastAsked && !inBag.has(w.id) && w.id !== last) {
        bag.splice(Math.floor(Math.random() * (bag.length + 1)), 0, w.id);
      }
    }
  }
  return bag.map((id) => byId.get(id));
}

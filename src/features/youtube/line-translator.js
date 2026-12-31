/* Dịch cuốn chiếu lời thoại, luôn đi trước chỗ đang xem một đoạn. Không biết gì về trình phát */

const WINDOW = 60;         // mỗi lượt khoảng ngần này giây lời thoại
const BATCH = 15;          // số đoạn tối đa một lượt (lõi cũng chỉ nhận chừng này)
const FIRST = 4;           // lượt đầu tiên ngắn để có tiếng sớm, lượt kế được xin ngay sau đó
const STALL = 7000;        // lượt dịch im quá số ms này mà sắp phải đọc thì xin lại ở lượt khác
const SOON = 30000;
const MAX_FAILS = 8;       // AI lỗi liên tiếp bấy nhiêu lần (khoảng 1 phút) thì thôi
const FATAL = ['auth', 'no-key', 'notfound'];

/**
 * stream: của client; meta(): { videoId, title, channel }
 * onRows(): vừa có thêm bản dịch hoặc vừa xong một lượt; onFail(): một lượt hỏng, sẽ tự thử lại; onFatal(error): không dùng được AI
 */
export function createLineTranslator({ stream, meta, onRows, onFail, onFatal }) {
  const vi = new Map();      // id đoạn -> bản dịch
  const dead = new Set();    // đoạn AI không dịch được
  const asked = new Map(), retried = new Set(), runs = new Set();
  let first = true, size = BATCH, fails = 0, error = '', waitUntil = 0, over = false;

  /** Số lượt còn đang chạy tốt. Lượt đứng im mà sắp phải đọc: nhả các đoạn còn thiếu cho lượt khác xin lại (lượt cũ trả lời thì vẫn nhận) */
  function busy(now) {
    let n = 0;
    for (const run of runs) {
      if (!run.slow && Date.now() - run.at > STALL && run.units.some((u) => !vi.has(u.id) && u.s < now + SOON)) {
        run.slow = true;
        for (const u of run.units) if (asked.get(u.id) === run) asked.delete(u.id);
      }
      if (!run.slow) n++;
    }
    return n;
  }

  /** Đóng một lượt; false nếu đã đóng trước đó */
  function close(run) {
    if (run.over) return false;
    run.over = true;
    runs.delete(run);
    for (const u of run.units) if (!vi.has(u.id) && asked.get(u.id) === run) asked.delete(u.id);
    if (run.call) run.call.cancel();
    return true;
  }

  function take(run, rows) {
    if (!Array.isArray(rows)) return;
    run.at = Date.now();
    run.got = true;
    for (const r of rows) if (r && typeof r.vi === 'string' && r.vi && !vi.has(r.id) && run.units.some((u) => u.id === r.id)) vi.set(r.id, r.vi.slice(0, 1000));
    for (const x of [...runs]) if (x.slow && x.units.every((u) => vi.has(u.id))) close(x); // lượt khác đã trả đủ
    if (!over) onRows();
  }

  function finish(run, r) {
    if (!close(run) || over) return;
    const { units } = run;
    if (r && r.ok) {
      fails = 0;
      size = BATCH;
      take(run, r.t);
      for (const u of units) {
        if (vi.has(u.id) || asked.has(u.id)) continue; // còn trong asked: lượt khác đang xin lại
        if (retried.has(u.id)) dead.add(u.id); else retried.add(u.id); // thiếu thì xin lại đúng 1 lần
      }
      if (!over) onRows();
      return;
    }
    const { code, error: why } = r || { code: 'network', error: 'Mất kết nối với extension.' };
    if (FATAL.includes(code)) return onFatal(why || 'Không gọi được AI.');
    if (units.every((u) => vi.has(u.id) || asked.has(u.id))) return; // lượt khác đã lo phần này
    // Không tắt ngay: phần đã dịch vẫn đọc tiếp, chỉ tắt khi hết câu để đọc mà AI vẫn lỗi
    fails = run.got ? 1 : fails + 1; // đã dịch được vài câu rồi mới đứt thì không tính là lỗi liên tiếp
    // AI trả lời hỏng: gửi lại y như cũ dễ hỏng tiếp, nên chia nhỏ lô; còn một câu mà vẫn hỏng thì bỏ câu đó
    const bad = code === 'parse';
    if (bad && units.length === 1) dead.add(units[0].id);
    if (bad) size = Math.ceil(units.length / 2);
    error = why || 'Không gọi được AI để dịch.';
    waitUntil = Date.now() + (bad ? 500 : 2000 * fails);
    onFail();
  }

  function start(units, before) {
    const run = { units, call: null, over: false, at: Date.now(), slow: false, got: false };
    for (const u of units) asked.set(u.id, run);
    runs.add(run);
    const prev = before.filter((u) => vi.has(u.id)).map((u) => ({ en: u.en, vi: vi.get(u.id) }));
    run.call = stream({ type: 'aiDubBatch', ...meta(), prev, items: units.map((u) => ({ id: u.id, en: u.en, max: u.max })) },
      (part) => { if (!run.over) take(run, part.t); }, { resend: false });
    run.call.then((r) => finish(run, r));
  }

  return {
    vi, dead,
    /** Câu này đã rõ kết quả chưa: có bản dịch, hoặc biết chắc không dịch được */
    settled: (id) => vi.has(id) || dead.has(id),
    get failing() { return fails > 0; },
    get gaveUp() { return fails >= MAX_FAILS; },
    get error() { return error; },
    /** Người xem dừng một lúc rồi xem tiếp: cho AI cơ hội mới */
    forgive() { if (fails >= MAX_FAILS) fails = 0; },
    /** Gọi đều: xin dịch phần kế nếu bản dịch chỉ còn đi trước chưa tới `lead` giây */
    pump({ units, next, now, lead, rate }) {
      if (busy(now) >= 2 || runs.size >= 4 || fails >= MAX_FAILS || Date.now() < waitUntil) return;
      const sec = 1000 * Math.max(1, rate);
      const lacks = (u) => !vi.has(u.id) && !asked.has(u.id) && !dead.has(u.id);
      let i = next;
      while (i < units.length && !lacks(units[i])) i++;
      const from = units[i], at = i;
      if (!from || from.s > now + lead * sec) return;
      const todo = [], most = Math.min(size, first ? FIRST : BATCH);
      while (i < units.length && todo.length < most && units[i].s < from.s + WINDOW * sec && lacks(units[i])) todo.push(units[i++]);
      first = false;
      start(todo, units.slice(Math.max(0, at - 3), at));
    },
    /** Vừa tua: bỏ các lượt không còn đoạn nào gần chỗ mới */
    dropFar(now, lead) {
      const a = now - 5000, z = now + (lead + WINDOW) * 1000;
      for (const run of [...runs]) if (!run.units.some((u) => u.s >= a && u.s <= z)) close(run);
    },
    stop() {
      over = true;
      for (const run of [...runs]) close(run);
    }
  };
}

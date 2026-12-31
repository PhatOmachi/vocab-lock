/* Hàng đợi dịch câu: gom lô, gửi song song, thử lại câu thiếu, giãn ra khi bị giới hạn tốc độ. Không chạm DOM. */

const PARALLEL = 4;
// Lô đầu nhỏ để câu đầu hiện sớm
const FIRST = { items: 4, chars: 600 }, NEXT = { items: 8, chars: 1500 };
const BACKOFF_S = [5, 15, 45]; // bị giới hạn lần thứ 1, 2, 3; lần thứ 4 thì dừng hẳn

/**
 * stream(yêu cầu, onPart) như client.stream
 * onChange(các khối có câu vừa đổi)   onStatus(chữ, { settings: có nên mời mở Cài đặt AI })
 */
export function createTranslateQueue({ stream, title, onChange, onStatus }) {
  let queue = [], streams = new Set(), gen = 0, inFlight = 0, first = true;
  let paused = false, stopped = false, blocked = false, quota = 0, backoffTimer = null, pumpTimer = null;

  const blocksOf = (list) => new Set(list.map((s) => s.block));
  const requeue = (list) => {
    const back = list.filter((s) => s.state === 'flight');
    for (const s of back) s.state = 'queued';
    queue = back.concat(queue);
  };

  function nextBatch() {
    const max = first ? FIRST : NEXT, out = [];
    let chars = 0;
    while (queue.length && out.length < max.items) {
      const s = queue[0];
      if (s.state === 'queued') {
        if (out.length && chars + s.en.length > max.chars) break;
        s.state = 'flight';
        out.push(s);
        chars += s.en.length;
      }
      queue.shift();
    }
    return out;
  }

  function pump() {
    while (!paused && !stopped && !blocked && !backoffTimer && inFlight < PARALLEL) {
      const list = nextBatch();
      if (!list.length) return;
      first = false;
      run(list);
    }
  }

  /** Ghi các dòng { id, vi } vào câu của lô; allow: trạng thái được phép ghi đè */
  function take(list, rows, allow) {
    const got = [];
    for (const row of Array.isArray(rows) ? rows : []) {
      const s = list.find((x) => x.sid === Number(row && row.id));
      if (!s || typeof row.vi !== 'string' || !row.vi || !allow.includes(s.state)) continue;
      s.vi = row.vi;
      s.state = 'done';
      got.push(s);
    }
    return got;
  }

  async function run(list) {
    const mine = gen;
    inFlight++;
    const p = stream({ type: 'aiTranslateBatch', gen, title: title(), items: list.map((s) => ({ id: s.sid, en: s.en })) }, (part) => {
      if (mine !== gen) return;
      const got = take(list, part.t, ['flight']);
      if (got.length) onChange(blocksOf(got));
    });
    streams.add(p);
    const r = await p;
    if (mine !== gen) return; // phiên cũ
    streams.delete(p);
    inFlight--;
    if (r && r.ok) finish(list, r);
    else failed(list, r && r.code);
    onChange(blocksOf(list));
    pump();
  }

  /** Thử lại mỗi câu một lần, lần sau thì để nguyên tiếng Anh */
  function retry(list) {
    for (const s of list) {
      if (s.state === 'done' || s.state === 'gone') continue;
      if (s.retry++ === 0) { s.state = 'queued'; queue.unshift(s); }
      else { s.state = 'fail'; s.vi = ''; }
    }
  }

  function finish(list, r) {
    quota = 0;
    take(list, r.t, ['flight', 'done']); // kết quả cuối là chuẩn: ghi đè cả câu đã hiện dần
    const missing = list.filter((s) => s.state === 'flight');
    retry(missing);
    if (missing.length) onStatus('Một số câu chưa dịch được, đang thử lại…');
  }

  function failed(list, code) {
    if (code === 'quota') return slowDown(list);
    if (code === 'no-key' || code === 'auth') {
      stopped = true;
      requeue(list);
      onStatus(code === 'no-key' ? 'Chưa cấu hình AI. Bấm “Cài đặt AI” để thiết lập.' : 'Lỗi xác thực AI. Kiểm tra lại cài đặt.', { settings: true });
      return;
    }
    retry(list);
    onStatus('Lỗi khi gọi AI, đang thử lại…');
  }

  function slowDown(list) {
    requeue(list);
    clearTimeout(backoffTimer);
    backoffTimer = null;
    const wait = BACKOFF_S[quota++];
    if (!wait) {
      stopped = true;
      onStatus('Nhà cung cấp AI đang giới hạn, bấm “Tiếp” để thử lại.', { settings: true });
      return;
    }
    onStatus(`Bị giới hạn tốc độ, thử lại sau ${wait} s`);
    backoffTimer = setTimeout(() => {
      backoffTimer = null;
      if (!paused && !stopped && !blocked) onStatus('');
      pump();
    }, wait * 1000);
  }

  function clearBackoff() {
    clearTimeout(backoffTimer);
    backoffTimer = null;
    quota = 0;
  }

  return {
    /** Đang dừng: người dùng bấm Dừng, hoặc lỗi cần người dùng xử lý */
    get held() { return paused || stopped; },
    add(sentences) {
      for (const s of sentences) if (s.state === 'idle') { s.state = 'queued'; queue.push(s); }
      // Gom các lần gọi trong cùng một nhịp thành một lô
      if (!pumpTimer) pumpTimer = setTimeout(() => { pumpTimer = null; pump(); }, 0);
    },
    pause() { paused = true; },
    resume() {
      paused = stopped = false;
      clearBackoff();
      onStatus('');
      pump();
    },
    /** Tạm ngưng vì lý do bên ngoài (đang khóa hỏi bài) */
    block(on) { blocked = on; if (!on) pump(); },
    stop() {
      gen++;
      const open = streams;
      streams = new Set();
      for (const p of open) p.cancel();
      queue = [];
      clearBackoff();
      clearTimeout(pumpTimer);
      pumpTimer = null;
    }
  };
}

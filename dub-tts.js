/* Vocab Lock – Thuyết minh YouTube: giọng đọc từ máy chủ TTS của người dùng.
   Mỗi câu mất vài giây mới có tiếng nên tạo trước các câu sắp tới; dub.js hỏi câu nào đã sẵn rồi phát.
   Gọi máy chủ và lưu âm thanh nằm ở background ('dubTts'), key không ra tới trang. */
var VLTTS = (() => {
  const AHEAD = 45000;       // tạo trước bao xa so với chỗ đang xem (ms)
  const MANY = 2;            // số câu tạo cùng lúc
  const KEEP = 90000;        // âm thanh của câu đã qua quá xa thì bỏ khỏi bộ nhớ (background còn bản lưu)
  const REST = 60000;        // hết lượt: nghỉ chừng này rồi thử lại, mỗi lần sau gấp đôi, tối đa 10 phút
  const STOP = ['auth', 'config', 'no-key', 'notfound']; // thử lại cũng vô ích

  /** onReady(): vừa có thêm câu đọc được; onTrouble(lỗi, tắt hẳn?): tạm nghỉ hoặc không dùng được máy chủ nữa */
  function create({ onReady, onTrouble }) {
    const clips = new Map(); // id đoạn -> { state: 'busy' | 'ok' | 'bad', s, url, a, z (giây) }
    const tries = new Map(); // id đoạn -> { n, at }
    let busy = 0, dead = false, off = '', until = 0, rests = 0, fails = 0;

    const ask = (m) => new Promise((resolve) => {
      try { chrome.runtime.sendMessage(m, (r) => { const e = chrome.runtime.lastError; resolve(e || !r ? { ok: false, code: 'network', error: 'Mất kết nối với extension.' } : r); }); } catch (e) { resolve({ ok: false, code: 'config', error: 'Extension vừa cập nhật, tải lại trang nhé.' }); }
    });

    async function open(r, text) {
      const bytes = VLAUD.fromB64(r.b64), url = URL.createObjectURL(new Blob([bytes], { type: r.type }));
      try {
        const pcm = (await new OfflineAudioContext(1, 1, VLAUD.SR).decodeAudioData(bytes.buffer)).getChannelData(0);
        const span = VLAUD.voiced(pcm);
        // Model đọc chữ thỉnh thoảng trả im lặng hoặc nói lan man: coi như hỏng
        if (!span || span[1] - span[0] > (text.length / VLDUB.CPS) * 2.5 + 3) throw new Error('bad');
        return { url, a: span[0], z: span[1] };
      } catch (e) { URL.revokeObjectURL(url); return null; }
    }

    function rest(ms, error) {
      until = Date.now() + ms;
      fails = 0;
      onTrouble(error, false);
    }

    async function make(u, text) {
      const clip = { state: 'busy', s: u.s }, t = tries.get(u.id) || { n: 0, at: 0 };
      clips.set(u.id, clip);
      busy++;
      const r = await ask({ type: 'dubTts', text, fresh: !!t.bad });
      const got = r.ok && !dead ? await open(r, text) : null;
      busy--;
      if (dead) { if (got) URL.revokeObjectURL(got.url); return; }
      if (got) {
        Object.assign(clip, got, { state: 'ok' });
        rests = fails = 0;
        return onReady();
      }
      clips.delete(u.id);
      if (STOP.includes(r.code)) { off = r.error; return onTrouble(off, true); }
      if (r.code === 'quota') { if (Date.now() >= until) rest(Math.max((r.wait || 0) * 1000, Math.min(600000, REST * 2 ** rests++)), r.error); return onReady(); }
      // Lỗi lẻ: thử lại câu đó đúng một lần; lỗi liền mấy câu thì cho máy chủ nghỉ
      if (t.n) clips.set(u.id, { state: 'bad', s: u.s }); else tries.set(u.id, { n: 1, at: Date.now() + 1200, bad: r.ok });
      if (++fails >= 4) rest(30000, r.error || 'Máy chủ TTS trả âm thanh hỏng.');
      onReady();
    }

    return {
      /** Gọi đều: tạo trước các đoạn đã dịch, tính từ đoạn sắp đọc. skip: các đoạn AI không dịch được */
      feed(units, next, vi, now, skip) {
        if (dead || off) return;
        for (const [id, c] of clips) if (c.url && (c.s < now - KEEP || c.s > now + AHEAD * 4)) { URL.revokeObjectURL(c.url); clips.delete(id); }
        if (Date.now() < until) return;
        for (let i = next; i < units.length && busy < MANY && units[i].s < now + AHEAD; i++) {
          const u = units[i], t = tries.get(u.id);
          // Các mẻ dịch chạy song song nên câu xa có khi có chữ trước: không để nó chiếm chỗ của câu sắp đọc
          if (!vi.has(u.id)) { if (skip.has(u.id)) continue; break; }
          if (!clips.has(u.id) && !(t && Date.now() < t.at)) make(u, vi.get(u.id));
        }
      },
      /** 'ok': phát được ngay; 'soon': đang tạo hoặc sắp tạo; 'no': máy chủ không lo được câu này */
      status(id) {
        const c = clips.get(id);
        if (c) return c.state === 'ok' ? 'ok' : c.state === 'busy' ? 'soon' : 'no';
        return off || Date.now() < until ? 'no' : 'soon';
      },
      clip: (id) => clips.get(id),
      get off() { return off; },
      get resting() { return Date.now() < until; },
      stop() { dead = true; for (const c of clips.values()) if (c.url) URL.revokeObjectURL(c.url); clips.clear(); }
    };
  }

  return { create };
})();

/* Vocab Lock – Thuyết minh YouTube: các hàm thuần (không chạm DOM, không gọi mạng) */
var VLDUB = (() => {
  const CPS = 15;        // ký tự/giây của giọng Edge vi-VN ở 1x (đo 13,5–17,5)
  const PAUSE = 0.8;     // giây nghỉ của giọng giữa hai câu, cũng là khoảng hở khi chuyển đoạn
  const MIN_VIDEO = 0.85; // video được chậm lại thấp nhất bao nhiêu lần tốc độ người xem chọn
  const SPACE = /[\s ​]+/;

  /**
   * Phụ đề json3 của YouTube -> [{ t: từ, s: mili giây }], đã sắp theo thời gian.
   * Phụ đề tự động có mốc từng từ; phụ đề do kênh làm thì chia thời lượng dòng theo số ký tự.
   */
  function parseJson3(body) {
    let j = body;
    if (typeof body === 'string') { try { j = JSON.parse(body); } catch (e) { return []; } }
    const events = j && Array.isArray(j.events) ? j.events.slice(0, 50000) : [];
    const out = [];
    const push = (text, s) => { if (/[\p{L}\p{N}]/u.test(text)) out.push({ t: text.slice(0, 80), s: Math.round(s) }); };
    for (const e of events) {
      if (!e || !Array.isArray(e.segs) || e.aAppend) continue;
      const t0 = Number(e.tStartMs);
      if (!Number.isFinite(t0) || t0 < 0) continue;
      const segs = e.segs.map((g) => ({ t: String((g && g.utf8) || ''), o: Number(g && g.tOffsetMs) || 0 }));
      if (segs.some((g) => g.o > 0)) {
        for (const g of segs) {
          if (/^\s*\[.*\]\s*$/.test(g.t)) continue; // [Music], [Applause]
          for (const w of g.t.replace(/>>+/g, ' ').split(SPACE)) push(w, t0 + g.o);
        }
        continue;
      }
      const full = segs.map((g) => g.t).join('').replace(/\[[^\]]*\]|[♪♫]|>>+/g, ' ');
      const words = full.split(SPACE).filter(Boolean);
      const total = words.reduce((n, w) => n + w.length + 1, 0) || 1;
      const dur = Math.max(0, Number(e.dDurationMs) || 0);
      let at = 0;
      for (const w of words) { push(w, t0 + (dur * at) / total); at += w.length + 1; }
    }
    return out.sort((a, b) => a.s - b.s);
  }

  /** Số ký tự tiếng Việt nên có cho một đoạn dài d giây (giọng còn tăng tốc được nên cho dư 15%) */
  function charBudget(d, cps = CPS) {
    return Math.max(12, Math.floor(Math.max(0, d - PAUSE) * cps * 1.15));
  }

  const STOP = /[.?!…]["'”’)]*$/, CLAUSE = /[,;:–—]["'”’)]*$/;

  /**
   * Gộp từ thành đoạn đọc. s = mốc bắt đầu (ms), d = số giây tới đoạn kế, w = mốc bắt đầu của từng từ (ms).
   * Ưu tiên ngắt ở cuối câu; câu dài thì ngắt ở dấu phẩy; không có dấu câu thì ngắt ở chỗ nghỉ dài nhất.
   * Dài nhất khoảng 13,5 giây. until (ms): mốc hết lời, dùng tính độ dài đoạn cuối.
   */
  function buildUnits(words, until) {
    const list = Array.isArray(words) ? words : [];
    const end = list.map((w, i) => (i + 1 < list.length ? list[i + 1].s : w.s + 1500)); // hết từ i = lúc từ kế bắt đầu
    const stopAt = new Array(list.length + 1).fill(Infinity); // lúc câu chứa từ i kết thúc
    for (let i = list.length - 1; i >= 0; i--) stopAt[i] = STOP.test(list[i].t) ? end[i] : stopAt[i + 1];

    const units = [];
    let a = 0; // từ đầu tiên của đoạn đang gộp
    const flush = (to) => {
      if (to < a) return;
      const part = list.slice(a, to + 1);
      units.push({ id: units.length + 1, s: list[a].s, en: part.map((w) => w.t).join(' ').slice(0, 800), w: part.map((w) => w.s) });
      a = to + 1;
    };
    /** Chỗ ngắt đỡ gượng nhất khi câu quá dài: khoảng nghỉ lớn nhất trong nửa sau của đoạn */
    const softest = (to) => {
      let best = to, top = -1;
      for (let k = a; k <= to; k++) {
        const d = end[k] - list[a].s;
        if (d < 6000 || d > 12000) continue;
        const score = end[k] - list[k].s + (CLAUSE.test(list[k].t) ? 400 : 0);
        if (score >= top) { top = score; best = k; }
      }
      return best;
    };
    list.forEach((w, i) => {
      const gap = end[i] - w.s, d = end[i] - list[a].s;
      if (STOP.test(w.t)) { if (d > 4500 || (d > 1500 && gap > 900)) flush(i); return; }
      const rest = stopAt[i + 1] - end[i];     // còn bao lâu nữa mới hết câu
      const near = d + rest <= 13500;          // sắp hết câu: chờ luôn cho trọn câu
      if ((gap > 2500 && d > 1500)
        || (CLAUSE.test(w.t) && d > 5500 && rest > 3000)
        || (near ? gap > 1200 && d > 5000 && rest > 2000 : (d > 5000 && gap > 650) || (d > 8000 && gap > 400))) flush(i);
      else if (!near && d > 12000) flush(softest(i));
    });
    flush(list.length - 1);
    units.forEach((u, i) => {
      const next = units[i + 1] ? units[i + 1].s : until > u.s ? until : u.s + 5000;
      u.d = Math.max(0.3, (next - u.s) / 1000);
      u.max = Math.min(700, charBudget(u.d - innerStops(u.en) * PAUSE)); // giọng cũng nghỉ sau mỗi câu bên trong
    });
    return units;
  }

  /**
   * Lời nghe được dần dần (Deepgram): lấy ra các đoạn đã chắc chắn, phần đuôi chưa trọn câu để lại chờ lời kế.
   * words: lời chưa chia đoạn; heard: đã nghe tới mốc nào (ms); all: lấy hết, không chờ nữa.
   * Trả { units, rest }.
   */
  function settle(words, heard, all) {
    if (!words.length) return { units: [], rest: [] };
    if (all) return { units: buildUnits(words, heard), rest: [] };
    let k = words.length - 1;
    while (k >= 0 && !STOP.test(words[k].t)) k--;
    let n = k + 1;                                       // số từ tới hết câu trọn vẹn cuối cùng
    const whole = n > 0;
    if (!whole) { if (heard - words[0].s < 16000) return { units: [], rest: words }; n = words.length; }
    const units = buildUnits(words.slice(0, n), words[n] ? words[n].s : heard);
    const last = units[units.length - 1];
    // Đoạn cuối còn ngắn thì để dành gộp với câu sau; không có dấu câu thì đoạn cuối luôn là phần dở
    if (!whole || last.d < 4.5) { units.pop(); n -= last.en.split(' ').length; }
    const rest = words.slice(n);
    // Sau câu trọn vẹn là một tràng dài không dấu câu: chia tiếp tràng đó
    if (whole && units.length && rest.length && heard - rest[0].s >= 16000) { const more = settle(rest, heard); return { units: units.concat(more.units), rest: more.rest }; }
    return { units, rest };
  }

  const LINGER = 3000;   // phụ đề ở lại tối đa bao lâu sau từ cuối (ms)
  const WORD_MAX = 1200; // người nói nghỉ lâu hơn chừng này thì thôi gạch chân từ vừa nói (ms)

  /**
   * Chia một đoạn thành các dòng phụ đề ngắn: [{ s, e, words: [{ t, s, e }] }], mốc tính bằng ms.
   * Đoạn không có mốc từng từ (u.w) thì chia thời gian theo số ký tự.
   */
  function capLines(u, max = 84) {
    const list = u.en.split(' '), end = u.s + u.d * 1000;
    let at = u.w;
    if (!Array.isArray(at) || at.length < list.length) {
      const total = u.en.length + 1, span = Math.min(end - u.s, total * 90); // người nói chậm nhất cũng khoảng 11 ký tự/giây
      let n = 0;
      at = list.map((t) => { const s = u.s + (span * n) / total; n += t.length + 1; return s; });
    }
    const lines = [];
    let cur = null, len = 0;
    list.forEach((t, i) => {
      const s = at[i], next = i + 1 < list.length ? at[i + 1] : end;
      const full = cur && (len + t.length + 1 > max || (len > max * 0.6 && /[.?!,;:…]$/.test(cur.words[cur.words.length - 1].t)));
      if (!cur || full) { if (cur) cur.e = s; cur = { s, e: end, words: [] }; lines.push(cur); len = -1; }
      cur.words.push({ t, s, e: Math.min(next, s + WORD_MAX) });
      len += t.length + 1;
    });
    if (cur) cur.e = Math.min(end, cur.words[cur.words.length - 1].s + LINGER);
    return lines;
  }

  /** Số đoạn đã bắt đầu tính tới mốc t (ms) */
  function begun(units, t) {
    let a = 0, b = units.length;
    while (a < b) { const m = (a + b) >> 1; if (units[m].s <= t) a = m + 1; else b = m; }
    return a;
  }

  const lineCache = new WeakMap();
  /** Dòng phụ đề và từ đang nói ở mốc t (ms): { unit, line, i } (i = -1: đang nghỉ giữa hai từ), null nếu không có lời */
  function captionAt(units, t) {
    const unit = units[begun(units, t) - 1];
    if (!unit) return null;
    if (!lineCache.has(unit)) lineCache.set(unit, capLines(unit));
    const line = lineCache.get(unit).find((l) => l.s <= t && t < l.e);
    return line ? { unit, line, i: line.words.findIndex((w) => w.s <= t && t < w.e) } : null;
  }

  // Từ hay mở đầu một vế: ngắt ngay trước chúng thì ít khi cắt đôi một cụm
  const LEAD = new Set('và nhưng để vì nên mà thì là của trong với cho khi nếu hoặc hay rồi từ tới đến ở như những các một do bởi tại sau trước theo về bằng còn chứ cũng đã đang sẽ có không được bị vẫn cái mỗi mọi mình bạn họ tôi chúng'.split(' '));
  const endsOf = (list) => { let n = -1; return list.map((t) => (n += t.length + 1)); };

  /** Cắt bản dịch của cả đoạn theo từng dòng phụ đề tiếng Anh, để dòng Việt nằm dưới đúng ý của dòng Anh */
  function splitVi(vi, lines) {
    const words = String(vi || '').split(/\s+/).filter(Boolean), n = lines.length;
    if (words.length < n * 2) return lines.map(() => words.join(' ')); // ngắn quá thì để cả câu ở mọi dòng
    const en = lines.flatMap((l) => l.words.map((w) => w.t)), enEnd = endsOf(en), viEnd = endsOf(words);
    // Hai bên cùng số câu thì khớp từng câu với nhau, không thì chia theo tỉ lệ cả đoạn
    const stops = (list, e) => e.filter((x, i) => STOP.test(list[i]) || i === list.length - 1);
    let a = stops(en, enEnd), b = stops(words, viEnd);
    if (a.length !== b.length) { a = a.slice(-1); b = b.slice(-1); }
    const place = (x) => {
      const k = a.findIndex((v) => x <= v), a0 = k ? a[k - 1] : 0, b0 = k ? b[k - 1] : 0;
      return b0 + ((x - a0) / (a[k] - a0)) * (b[k] - b0);
    };
    const out = [];
    let from = 0, count = 0;
    for (let k = 0; k < n - 1; k++) {
      count += lines[k].words.length;
      const last = en[count - 1], want = place(enEnd[count - 1]);
      const hard = STOP.test(last) ? 24 : CLAUSE.test(last) ? 14 : 10; // dòng Anh hết câu thì dòng Việt càng nên hết câu
      let best = from, least = Infinity;
      for (let i = from; i < words.length - (n - 1 - k); i++) {
        const rough = STOP.test(words[i]) ? 0 : CLAUSE.test(words[i]) ? (STOP.test(last) ? 14 : 2) : hard + (LEAD.has(words[i + 1].toLowerCase()) ? 0 : 7);
        const cost = Math.abs(viEnd[i] - want) + rough;
        if (cost < least) { least = cost; best = i; }
      }
      out.push(words.slice(from, best + 1).join(' '));
      from = best + 1;
    }
    out.push(words.slice(from).join(' '));
    return out;
  }

  const viCache = new WeakMap();
  /** Dòng tiếng Việt đi với dòng phụ đề đang hiện. cap: kết quả của captionAt; vi: bản dịch cả đoạn */
  function viAt(cap, vi) {
    if (!cap || !vi) return '';
    const lines = lineCache.get(cap.unit);
    let c = viCache.get(cap.unit);
    if (!c || c.vi !== vi) viCache.set(cap.unit, c = { vi, list: splitVi(vi, lines) });
    return c.list[lines.indexOf(cap.line)] || '';
  }

  /** Từ để tra nghĩa: bỏ dấu câu dính ở hai đầu */
  const bareWord = (t) => String(t || '').replace(/^[^\p{L}\p{N}$€£]+|[^\p{L}\p{N}%+#]+$/gu, '');

  /** Cụm từ, cả câu: như trên nhưng giữ dấu hỏi, dấu than vì có ích cho bản dịch */
  const barePhrase = (t) => String(t || '').replace(/^[^\p{L}\p{N}$€£]+|[^\p{L}\p{N}%+#?!]+$/gu, '');

  /** Đoạn nên đọc khi đang ở mốc t (ms): đoạn hiện tại nếu mới qua chưa tới một nửa, không thì đoạn kế */
  function locate(units, t) {
    let i = 0;
    while (i < units.length && units[i].s + units[i].d * 500 < t) i++;
    return i;
  }

  /** Đoạn đang phát ở mốc t (ms), đã dứt lời thì đoạn kế. Khác locate(): qua quá nửa vẫn tính, vì phụ đề của nó còn trên màn hình */
  function playing(units, t) {
    const i = begun(units, t) - 1;
    return i >= 0 && t < units[i].s + units[i].d * 1000 ? i : i + 1;
  }

  /** Số chỗ nghỉ cuối câu nằm giữa đoạn */
  const innerStops = (vi) => (String(vi).trim().match(/[.?!…]+["'”’)]*\s+(?=\S)/g) || []).length;

  /** Tốc độ giọng khi người xem tua nhanh video: nhanh theo, tối đa 2x */
  const withVideo = (voice, rate) => (rate > 1 ? Math.min(2, voice * rate) : voice);

  /**
   * Chọn tốc độ giọng và tốc độ video cho một đoạn.
   * win: giây video tới đoạn kế; late: giây thật đã trễ; rate: tốc độ người xem chọn.
   * need: số giây đọc ở 1x nếu đã biết (âm thanh tạo sẵn), không thì ước theo số chữ; gap: khoảng hở trước đoạn kế.
   * fixed: tốc độ đọc người dùng chọn, câu nào cũng đọc đúng mức đó; 0 = tự động, vừa thì 1x, thiếu thời gian thì nhanh dần tới maxRate.
   * Trả { voice, video, over } — over = số giây thật vẫn bị lố sau khi đã tăng/giảm hết mức.
   */
  function planSpeech({ vi, win, rate = 1, late = 0, cps = CPS, fixed = 0, maxRate = 1.4, gap = PAUSE, need = String(vi || '').length / cps + innerStops(vi) * PAUSE }) {
    const avail = Math.max(0.5, win / rate - Math.max(0, late) - gap);
    const voice = fixed ? withVideo(fixed, rate) : Math.min(withVideo(maxRate, rate), Math.max(1, need / avail));
    const left = need / voice;
    const video = left > avail * 1.02 ? rate * Math.max(MIN_VIDEO, avail / left) : rate;
    return { voice: Math.round(voice * 100) / 100, video: Math.round(video * 100) / 100, over: Math.max(0, left - avail * (rate / video)) };
  }

  /** Vị trí bắt đầu của từ cuối cùng có thể đọc được */
  function lastWordAt(vi) {
    const m = /[\p{L}\p{N}%$€£+]+[^\p{L}\p{N}\s]*\s*$/u.exec(String(vi || ''));
    return m ? m.index : 0;
  }

  return { CPS, PAUSE, parseJson3, charBudget, buildUnits, settle, capLines, captionAt, viAt, bareWord, barePhrase, locate, playing, innerStops, planSpeech, lastWordAt };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = VLDUB;

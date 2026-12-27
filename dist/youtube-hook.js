/* File sinh ra từ src/ bằng "npm run build" — đừng sửa trực tiếp */
(() => {
  // src/core/dub/audio.js
  var KEEP = 6e6;
  var JOIN = 80;
  var concat = (parts) => {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) {
      out.set(p, at);
      at += p.length;
    }
    return out;
  };
  var same = (a, b) => a === b || a.length === b.length && a.every((x, i) => x.length === b[i].length && x.every((v, k) => v === b[i][k]));
  function vint(b, p, keepMark) {
    if (p >= b.length) return null;
    let n = 1;
    while (n <= 8 && !(b[p] & 128 >> n - 1)) n++;
    if (n > 8) return false;
    if (p + n > b.length) return null;
    let v = keepMark ? b[p] : b[p] & 255 >> n, ones = !keepMark && v === 255 >> n;
    for (let i = 1; i < n; i++) {
      v = v * 256 + b[p + i];
      if (b[p + i] !== 255) ones = false;
    }
    return [v, n, ones];
  }
  function clusterSpan(b, p, z) {
    let t = 0, last = 0;
    while (p < z) {
      const id = vint(b, p, true), size = id && vint(b, p + id[1]);
      if (!id || !size) break;
      const h = p + id[1] + size[1];
      if (id[0] === 231) {
        t = 0;
        for (let i = 0; i < size[0]; i++) t = t * 256 + b[h + i];
      }
      let blk = id[0] === 163 ? h : -1;
      if (id[0] === 160) {
        const bi = vint(b, h, true), bs = bi && vint(b, h + bi[1]);
        if (bi && bs && bi[0] === 161) blk = h + bi[1] + bs[1];
      }
      if (blk >= 0) {
        const tr = vint(b, blk);
        if (tr) last = Math.max(last, (b[blk + tr[1]] << 8 | b[blk + tr[1] + 1]) << 16 >> 16);
      }
      p = h + size[0];
    }
    return { t, end: t + last + 20 };
  }
  function stepWebm(s, b, out) {
    let p = 0;
    for (; ; ) {
      const id = vint(b, p, true);
      if (id === null) break;
      const size = id && vint(b, p + id[1]);
      if (size === null) break;
      if (!id || !size) return b.length;
      const h = p + id[1] + size[1];
      if (id[0] === 440786851) s.init = [];
      if (id[0] === 408125543) {
        s.init.push(b.slice(p, h));
        p = h;
        continue;
      }
      if (size[2]) return b.length;
      if (h + size[0] > b.length) {
        s.need = h + size[0] - p;
        break;
      }
      const z = h + size[0];
      if (id[0] === 524531317) out.push({ ...clusterSpan(b, h, z), data: b.slice(p, z) });
      else s.init.push(b.slice(p, z));
      p = z;
    }
    return p;
  }
  var u32 = (b, p) => (b[p] << 24 | b[p + 1] << 16 | b[p + 2] << 8 | b[p + 3]) >>> 0;
  var name = (b, p) => String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
  function box(b, a, z, path) {
    for (let p = a; p + 8 <= z; ) {
      const n = u32(b, p);
      if (n < 8) return -1;
      if (name(b, p + 4) === path[0]) return path.length === 1 ? p + 8 : box(b, p + 8, Math.min(z, p + n), path.slice(1));
      p += n;
    }
    return -1;
  }
  function moofSpan(b, scale, trexDur) {
    const tfdt = box(b, 0, b.length, ["moof", "traf", "tfdt"]), tfhd = box(b, 0, b.length, ["moof", "traf", "tfhd"]), trun = box(b, 0, b.length, ["moof", "traf", "trun"]);
    if (tfdt < 0 || trun < 0 || !scale) return null;
    const t = b[tfdt] ? u32(b, tfdt + 4) * 4294967296 + u32(b, tfdt + 8) : u32(b, tfdt + 4);
    let dur = trexDur;
    if (tfhd >= 0) {
      const f2 = u32(b, tfhd) & 16777215;
      if (f2 & 8) dur = u32(b, tfhd + 8 + (f2 & 1 ? 8 : 0) + (f2 & 2 ? 4 : 0));
    }
    const f = u32(b, trun) & 16777215, n = u32(b, trun + 4);
    let sum = n * dur;
    if (f & 256) {
      const step = [256, 512, 1024, 2048].reduce((k, x) => k + (f & x ? 4 : 0), 0);
      let p = trun + 8 + (f & 1 ? 4 : 0) + (f & 4 ? 4 : 0);
      sum = 0;
      for (let i = 0; i < n && p + 4 <= b.length; i++, p += step) sum += u32(b, p);
    }
    return { t: t / scale * 1e3, end: (t + sum) / scale * 1e3 };
  }
  function stepMp4(s, b, out) {
    let p = 0;
    while (p + 8 <= b.length) {
      const n = u32(b, p), k = name(b, p + 4);
      if (n < 8 || !/^[a-zA-Z0-9 ]{4}$/.test(k)) return b.length;
      if (p + n > b.length) {
        s.need = n;
        break;
      }
      const one = b.slice(p, p + n);
      if (k === "ftyp") {
        s.init = [one];
        s.moof = null;
      } else if (k === "moov") {
        s.init.push(one);
        const md = box(one, 0, one.length, ["moov", "trak", "mdia", "mdhd"]), tx = box(one, 0, one.length, ["moov", "mvex", "trex"]);
        s.scale = md < 0 ? 0 : u32(one, md + (one[md] ? 20 : 12));
        s.trex = tx < 0 ? 0 : u32(one, tx + 12);
      } else if (k === "moof") s.moof = one;
      else if (k === "mdat" && s.moof) {
        const span = moofSpan(s.moof, s.scale, s.trex);
        if (span) out.push({ ...span, data: concat([s.moof, one]) });
        s.moof = null;
      }
      p += n;
    }
    return p;
  }
  function makeTrack(mime, old = []) {
    const s = { init: [], need: 0, moof: null, scale: 0, trex: 0 };
    const step = /mp4/i.test(mime) ? stepMp4 : stepWebm;
    let parts = [], have = 0, pieces = old;
    return {
      get pieces() {
        return pieces;
      },
      cut() {
        parts = [];
        have = 0;
        s.need = 0;
        s.moof = null;
      },
      push(u8, offset = 0, now = 0) {
        parts.push(u8);
        have += u8.length;
        if (have < s.need) return;
        s.need = 0;
        const b = parts.length === 1 ? parts[0] : concat(parts), out = [];
        const used = step(s, b, out);
        const rest = b.slice(used);
        parts = rest.length ? [rest] : [];
        have = rest.length;
        for (const x of out) {
          const init = s.init;
          const one = { t: x.t + offset, end: x.end + offset, init, data: x.data };
          pieces = pieces.filter((q) => Math.abs(q.t - one.t) > 500);
          pieces.push(one);
        }
        if (!out.length) return;
        pieces.sort((a, z) => a.t - z.t);
        for (let sum = pieces.reduce((n, q) => n + q.data.length, 0); sum > KEEP && pieces.length > 1; ) {
          const far = Math.abs(pieces[0].t - now) > Math.abs(pieces[pieces.length - 1].t - now) ? 0 : pieces.length - 1;
          sum -= pieces.splice(far, 1)[0].data.length;
        }
      },
      /** Tiếng liền mạch từ khúc chứa mốc from tới khi phủ mốc to: { t0, t1, stop, data } hoặc null */
      pick(from, to) {
        let i = pieces.findIndex((q) => q.t <= from + JOIN && q.end > from + JOIN);
        if (i < 0) return null;
        const run = [pieces[i]];
        let stop = false;
        for (let nx = pieces[++i]; run[run.length - 1].end < to && nx && Math.abs(nx.t - run[run.length - 1].end) < JOIN; nx = pieces[++i]) {
          if (!same(nx.init, run[0].init)) {
            stop = true;
            break;
          }
          run.push(nx);
        }
        return { t0: run[0].t, t1: run[run.length - 1].end, stop, data: concat([...run[0].init, ...run.map((q) => q.data)]) };
      }
    };
  }

  // src/core/util/bytes.js
  function bufToB64(buf) {
    const bytes = new Uint8Array(buf);
    let s = "";
    const step = 32768;
    for (let i = 0; i < bytes.length; i += step) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    }
    return btoa(s);
  }

  // src/features/youtube/hook-client.js
  var HOOK = { cmd: "vl-dub-cmd", data: "vl-dub-data", audio: "vl-dub-audio", cc: "vl-dub-cc" };

  // src/features/youtube/page.js
  var $ = (sel) => document.querySelector(sel);
  var isShorts = () => location.pathname.startsWith("/shorts/");
  var playerId = () => isShorts() ? "shorts-player" : "movie_player";
  var player = () => document.getElementById(playerId());
  var videoEl = () => $(`#${playerId()} video`);

  // src/features/youtube/hook.js
  function installHook() {
    const MAX = 5e6;
    const bodies = /* @__PURE__ */ new Map();
    const waiters = /* @__PURE__ */ new Set();
    let prev = null;
    const store = (url, xhr) => {
      const u = new URL(url, location.href);
      const lang = u.searchParams.get("lang") || "";
      if (!/^en\b/i.test(lang) || u.searchParams.get("tlang")) return;
      let body = "";
      if (!xhr.responseType || xhr.responseType === "text") body = xhr.responseText;
      else if (xhr.responseType === "json") body = JSON.stringify(xhr.response);
      else if (xhr.responseType === "arraybuffer") body = new TextDecoder().decode(xhr.response);
      if (!body || body.length < 20 || body.length > MAX || body[0] !== "{") return;
      const kind = u.searchParams.get("kind") === "asr" ? "asr" : "manual";
      const key = `${u.searchParams.get("v")}|${kind}`;
      bodies.delete(key);
      bodies.set(key, { lang, kind, body });
      while (bodies.size > 6) bodies.delete(bodies.keys().next().value);
      for (const f of [...waiters]) f();
    };
    const open = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function(method, url) {
      if (String(url).includes("/api/timedtext")) {
        this.addEventListener("load", () => {
          try {
            store(String(url), this);
          } catch (e) {
          }
        });
      }
      return open.apply(this, arguments);
    };
    const tracks = [];
    const bySb = /* @__PURE__ */ new WeakMap();
    if (window.MediaSource && window.SourceBuffer) {
      const add = MediaSource.prototype.addSourceBuffer, append = SourceBuffer.prototype.appendBuffer;
      const abort = SourceBuffer.prototype.abort, change = SourceBuffer.prototype.changeType;
      const watch = (ms, sb, mime) => {
        if (!/^audio\//i.test(mime)) return;
        const old = bySb.get(sb);
        if (old) tracks.splice(tracks.indexOf(old), 1);
        const one = { ms, sb, track: makeTrack(mime, old ? old.track.pieces : []) };
        bySb.set(sb, one);
        tracks.push(one);
        while (tracks.length > 3) bySb.delete(tracks.shift().sb);
      };
      MediaSource.prototype.addSourceBuffer = function(mime) {
        const sb = add.apply(this, arguments);
        try {
          watch(this, sb, String(mime));
        } catch (e) {
        }
        return sb;
      };
      SourceBuffer.prototype.appendBuffer = function(data) {
        let one = null, copy = null, offset = 0;
        try {
          one = bySb.get(this);
          if (one) {
            copy = data instanceof ArrayBuffer ? new Uint8Array(data.slice(0)) : new Uint8Array(data.buffer, data.byteOffset, data.byteLength).slice();
            offset = this.timestampOffset * 1e3;
          }
        } catch (e) {
          one = null;
        }
        const r = append.apply(this, arguments);
        if (one) try {
          const v = videoEl();
          one.track.push(copy, offset, v ? v.currentTime * 1e3 : 0);
        } catch (e) {
          one.track.cut();
        }
        return r;
      };
      SourceBuffer.prototype.abort = function() {
        try {
          const one = bySb.get(this);
          if (one) one.track.cut();
        } catch (e) {
        }
        return abort.apply(this, arguments);
      };
      if (change) SourceBuffer.prototype.changeType = function(mime) {
        const r = change.apply(this, arguments);
        try {
          const one = bySb.get(this);
          if (one) watch(one.ms, this, String(mime));
        } catch (e) {
        }
        return r;
      };
    }
    function audio(m) {
      const v = videoEl();
      const one = v && [...tracks].reverse().find((x) => x.ms.readyState !== "closed" && Math.abs(x.ms.duration - v.duration) < 1);
      const got = one && one.track.pick(Number(m.from), Number(m.to));
      const out = { videoId: m.videoId, n: m.n, status: got ? "ok" : "none", seen: !!one };
      if (got) Object.assign(out, { t0: got.t0, t1: got.t1, stop: got.stop, b64: bufToB64(got.data) });
      document.dispatchEvent(new CustomEvent(HOOK.audio, { detail: JSON.stringify(out) }));
    }
    const reply = (o) => document.dispatchEvent(new CustomEvent(HOOK.data, { detail: JSON.stringify(o) }));
    const waitFor = (test, ms) => new Promise((resolve) => {
      const done = (v) => {
        waiters.delete(check);
        clearInterval(timer);
        clearTimeout(end);
        resolve(v);
      };
      const check = () => {
        let v = null;
        try {
          v = test();
        } catch (e) {
          v = null;
        }
        if (v) done(v);
      };
      const timer = setInterval(check, 200);
      const end = setTimeout(() => done(null), ms);
      waiters.add(check);
      check();
    });
    async function load(videoId, skip) {
      const resp = await waitFor(() => {
        const r = player().getPlayerResponse();
        return r && r.videoDetails && r.videoDetails.videoId === videoId ? r : null;
      }, 6e3);
      const p = player();
      if (!resp || !p) return reply({ videoId, status: "timeout" });
      const info = {
        videoId,
        title: String(resp.videoDetails.title || ""),
        channel: String(resp.videoDetails.author || ""),
        live: !!(resp.videoDetails.isLive || resp.playabilityStatus && resp.playabilityStatus.liveStreamability)
      };
      const list = ((resp.captions || {}).playerCaptionsTracklistRenderer || {}).captionTracks || [];
      if (!list.length) return reply({ ...info, status: "no-captions" });
      const en = list.filter((t) => /^en\b/i.test(t.languageCode || ""));
      const track = en.find((t) => t.kind !== "asr") || en[0];
      if (!track) return reply({ ...info, status: "no-english", asr: String((list.find((t) => t.kind === "asr") || {}).languageCode || "") });
      const kind = track.kind === "asr" ? "asr" : "manual";
      if (skip.includes(kind)) return reply({ ...info, status: "skipped", kind });
      const got = () => bodies.get(`${videoId}|${kind}`);
      let cur = null;
      try {
        cur = p.getOption("captions", "track");
      } catch (e) {
      }
      if (!prev || prev.videoId !== videoId) {
        prev = { videoId, p, on: !!(p.isSubtitlesOn && p.isSubtitlesOn()), track: cur && cur.languageCode ? cur : null };
      }
      const show = () => {
        try {
          p.loadModule("captions");
        } catch (e) {
        }
        try {
          if (p.isSubtitlesOn && !p.isSubtitlesOn()) p.toggleSubtitlesOn();
        } catch (e) {
        }
        try {
          p.setOption("captions", "track", { languageCode: track.languageCode, kind: track.kind || "", vss_id: track.vssId });
        } catch (e) {
        }
      };
      show();
      let hit = await waitFor(got, 3500);
      if (!hit) {
        try {
          p.unloadModule("captions");
        } catch (e) {
        }
        await new Promise((r) => setTimeout(r, 300));
        show();
        hit = await waitFor(got, 4500);
      }
      reply(hit ? { ...info, status: "ok", kind, body: hit.body } : { ...info, status: "timeout" });
    }
    function restoreCc(on) {
      const was = prev;
      prev = null;
      if (!was) return;
      const { p } = was;
      try {
        const now = !!(p.isSubtitlesOn && p.isSubtitlesOn()), want = typeof on === "boolean" ? on : was.on;
        if (want !== now) p.toggleSubtitles();
        if (want && was.track) p.setOption("captions", "track", was.track);
      } catch (e) {
      }
    }
    function captions(on) {
      const p = player(), isOn = () => !!(p && p.isSubtitlesOn && p.isSubtitlesOn());
      if (typeof on === "boolean" && p && on !== isOn()) p.toggleSubtitles();
      document.dispatchEvent(new CustomEvent(HOOK.cc, { detail: JSON.stringify({ on: isOn() }) }));
    }
    document.addEventListener(HOOK.cmd, (e) => {
      let m = null;
      try {
        m = JSON.parse(e.detail);
      } catch (err) {
        return;
      }
      if (!m) return;
      if (m.cmd === "load" && /^[\w-]{6,20}$/.test(m.videoId)) load(m.videoId, m.skip || []).catch(() => reply({ videoId: m.videoId, status: "timeout" }));
      else if (m.cmd === "restoreCc") restoreCc(m.on);
      else if (m.cmd === "cc") {
        try {
          captions(m.on);
        } catch (err) {
        }
      } else if (m.cmd === "audio") {
        try {
          audio(m);
        } catch (err) {
        }
      }
    });
  }

  // src/entries/youtube-hook.js
  if (!window.__vlDubHook) {
    Object.defineProperty(window, "__vlDubHook", { value: true });
    installHook();
  }
})();

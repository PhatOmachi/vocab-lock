/* File sinh ra từ src/ bằng "npm run build" — đừng sửa trực tiếp */
(() => {
  // src/platform/chrome/offscreen-host.js
  var OFFSCREEN = "vl-offscreen";

  // src/platform/chrome/offscreen-page.js
  function serveOffscreen({ player, recorder }) {
    const jobs = {
      play: async (m) => ({ ok: await player.play(m.url, m.rate) }),
      recStart: (m) => recorder.start(m),
      recStop: (m) => recorder.stop(m),
      recCancel: async () => {
        await recorder.cancel();
        return { ok: true };
      }
    };
    chrome.runtime.onMessage.addListener((m, sender, reply) => {
      if (!m || m.target !== OFFSCREEN || !Object.hasOwn(jobs, m.type)) return false;
      jobs[m.type](m).then(reply, (e) => reply({ ok: false, error: "unknown", detail: String(e) }));
      return true;
    });
  }

  // src/platform/web/player.js
  function createWebPlayer() {
    let audio = null;
    return {
      async play(url, rate) {
        if (audio) audio.pause();
        audio = new Audio(url);
        audio.preservesPitch = true;
        audio.playbackRate = rate || 1;
        try {
          await audio.play();
          return true;
        } catch (e) {
          return false;
        }
      }
    };
  }

  // src/core/speech/transcribe.js
  async function transcribe({ fetch: fetch2, audio, type, key, model, lang, base }) {
    const call = (name) => fetch2(`${base}listen?model=${encodeURIComponent(name)}&language=${encodeURIComponent(lang)}&smart_format=true`, {
      method: "POST",
      headers: { Authorization: "Token " + key, "Content-Type": type },
      body: audio
    });
    let res;
    try {
      res = await call(model);
      if (res.status === 400 && model !== "nova-2") res = await call("nova-2");
    } catch (e) {
      return { ok: false, error: "network" };
    }
    if (res.status === 401 || res.status === 403) return { ok: false, error: "auth" };
    if (!res.ok) return { ok: false, error: "http", detail: `${res.status} ${(await res.text()).slice(0, 200)}` };
    const channel = (((await res.json()).results || {}).channels || [])[0] || {};
    const best = (channel.alternatives || [])[0] || {};
    return {
      ok: true,
      transcript: best.transcript || "",
      confidence: best.confidence || 0,
      words: (best.words || []).map((w) => ({ word: w.word, confidence: w.confidence }))
    };
  }

  // src/platform/web/recorder.js
  var MIN_BYTES = 800;
  var TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"];
  var mimeType = () => window.MediaRecorder && TYPES.find((t) => MediaRecorder.isTypeSupported(t)) || "";
  function createWebRecorder() {
    let rec = null, stream = null, chunks = [], stopped = null, limit = 0;
    function release() {
      clearTimeout(limit);
      if (stream) for (const t of stream.getTracks()) t.stop();
      stream = rec = null;
    }
    return {
      async start({ maxMs }) {
        if (rec) release();
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        } catch (e) {
          return { ok: false, error: /NotAllowed|Permission|Security/i.test(e.name + e.message) ? "mic-denied" : "mic-error", detail: String(e) };
        }
        chunks = [];
        const type = mimeType();
        rec = new MediaRecorder(stream, type ? { mimeType: type } : void 0);
        rec.ondataavailable = (e) => {
          if (e.data && e.data.size) chunks.push(e.data);
        };
        stopped = new Promise((r) => {
          rec.onstop = r;
        });
        rec.start();
        limit = setTimeout(() => {
          if (rec && rec.state === "recording") rec.stop();
        }, maxMs || 8e3);
        return { ok: true };
      },
      async stop(recognizer) {
        if (!rec) return { ok: false, error: "not-recording" };
        if (rec.state === "recording") rec.stop();
        await stopped;
        const audio = new Blob(chunks, { type: rec && rec.mimeType || "audio/webm" });
        release();
        if (audio.size < MIN_BYTES) return { ok: false, error: "empty" };
        return transcribe({ ...recognizer, fetch: (...a) => fetch(...a), audio, type: audio.type.split(";")[0] });
      },
      async cancel() {
        try {
          if (rec && rec.state === "recording") rec.stop();
        } catch (e) {
        }
        release();
      }
    };
  }

  // src/entries/offscreen.js
  serveOffscreen({ player: createWebPlayer(), recorder: createWebRecorder() });
})();

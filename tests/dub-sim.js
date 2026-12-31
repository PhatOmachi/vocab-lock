/* Chạy phần thuyết minh YouTube thật (src/entries/youtube.js) bằng đồng hồ ảo, máy chủ TTS giả tạo tuần tự với tốc độ cho trước.
   sim({ rtf, edge, sec }) -> { holds: [{ at, ms, why }], edge, clips, played, wall } */
const path = require('path'), vm = require('vm');
const { build } = require('esbuild');
const { load } = require('./helpers/sources.js');
const fixtures = require('./helpers/fixtures');
const ROOT = path.resolve(__dirname, '..');
const CORE = load('dub');

/* Phần vẽ, và phần cần âm thanh thật, thì thay bằng bản giả (biến SIM trong vm) */
const FAKES = {
  'menu.js': 'export const createMenu = (o) => SIM.menu(o);',
  'caption.js': 'export const createCaption = () => ({ style() {}, show() {}, look() {}, remove() {}, top: 0 });',
  'ear.js': 'export const createEar = null;',
  'vi-voice.js': 'export const viVoice = async () => SIM.voice;',
  'bytes.js': 'export const b64ToBytes = (s) => ({ d: s, buffer: { d: s } }); export const bufToB64 = null;',
  'audio.js': 'export const SR = 16000; export const voiced = (p) => [0, Number(p.d)];'
};
const fakes = {
  name: 'fakes',
  setup(b) {
    b.onResolve({ filter: /\.js$/ }, (a) => (Object.hasOwn(FAKES, path.basename(a.path)) ? { path: path.basename(a.path), namespace: 'fake' } : null));
    b.onLoad({ filter: /.*/, namespace: 'fake' }, (a) => ({ contents: FAKES[a.path] }));
  }
};
let code = null;
const script = () => (code ||= build({
  entryPoints: ['src/entries/youtube.js'], absWorkingDir: ROOT, bundle: true, write: false, format: 'iife', charset: 'utf8', loader: { '.css': 'text' }, plugins: [fakes]
}).then((r) => r.outputFiles[0].text));

const cap = fixtures.read('cap-8UhmigPCVS0.json', 'utf8');
/** Phụ đề của một clip dài sec giây: phần đầu của video mẫu */
const shortCap = (sec) => { const j = JSON.parse(cap); j.events = j.events.filter((e) => e.tStartMs + (e.dDurationMs || 0) <= sec * 1000); return JSON.stringify(j); };
const VI = JSON.parse(fixtures.read('vi-8UhmigPCVS0.json', 'utf8'));
const viList = Array.isArray(VI) ? VI : VI.t || VI;
const viText = (id) => { const r = viList[id - 1]; return r && r.vi; };

async function sim({ rtf = 0.5, edge = true, sec = 240, cps = 20, aiMs = 1500, aiLine = 350, seekAt = 0, seekTo = 0, fail = null, playAt = 0, skip = [], settings = {}, row = 'voice', pauseAt = 0, badAi = 0, shorts = false, loop = 0, leaveAt = 0 } = {}) {
  const src = await script();
  let T = 1e6, seq = 0; const q = [];
  const setT = (fn, ms = 0, every = 0) => { q.push({ at: T + Math.max(0, ms), fn, every, id: ++seq }); return seq; };
  const clr = (id) => { const i = q.findIndex((x) => x.id === id); if (i >= 0) q.splice(i, 1); };
  class FDate extends Date { static now() { return T; } }
  const evs = () => { const m = new Map(); return { addEventListener: (t, f) => { if (!m.has(t)) m.set(t, new Set()); m.get(t).add(f); }, removeEventListener: (t, f) => m.get(t) && m.get(t).delete(f), dispatchEvent: (e) => { for (const f of [...(m.get(e.type) || [])]) f(e); return true; } }; };
  const node = () => { const n = { style: {}, dataset: {}, isConnected: true, append() {}, remove() {}, replaceChildren(...a) { n.kids = a; }, setAttribute() {}, getAttribute: () => 'true', insertBefore() {}, blur() {}, animate: () => ({ cancel() {} }), attachShadow: () => node(), classList: { contains: () => false }, ...evs() }; return n; };
  const log = { holds: [], edge: 0, clips: 0, notes: [], reqs: [], speech: [], skipped: [], asks: [], loops: 0, cutAtLoop: 0, types: [] };
  // video
  let ct = 0, last = T, paused = false, rate = 1; const ve = evs();
  const sync = () => { if (!paused) ct += ((T - last) / 1000) * rate; last = T; if (loop && ct >= loop) { ct = 0; log.loops++; log.cutAtLoop += speaking ? 1 : 0; ve.dispatchEvent({ type: 'seeking' }); } };
  let speaking = false; // giọng đang đọc dở
  const v = { ...ve, isConnected: true, loop: !!loop, duration: loop || 600, ended: false, muted: false, seeking: false, volume: 1,
    get paused() { return paused; }, get currentTime() { sync(); return ct; }, set currentTime(x) { sync(); ct = x; ve.dispatchEvent({ type: 'seeking' }); },
    get playbackRate() { return rate; }, set playbackRate(x) { sync(); rate = x; },
    pause() { if (paused) return; sync(); paused = true; log.holds.push({ at: ct, t0: T, ms: 0 }); setT(() => ve.dispatchEvent({ type: 'pause' }), 1); },
    play() { if (paused) { sync(); paused = false; const h = log.holds.at(-1); h.ms = T - h.t0; setT(() => ve.dispatchEvent({ type: 'play' }), 1); } return Promise.resolve(); } };
  const P = node(); P.querySelector = () => null; P.getBoundingClientRect = () => ({ top: 0, bottom: 800, height: 800 });
  const doc = { ...evs(), hidden: false, head: node(), documentElement: node(), createElement: (t) => { const n = node(); n.tag = t; return n; }, createElementNS: node, createTextNode: (t) => t, getElementById: (id) => (id === (shorts ? 'shorts-player' : 'movie_player') ? P : null), querySelectorAll: () => [],
    querySelector: (s) => (s.includes('video') ? v : s.includes('subtitles-button') ? { ...btnCc } : null) };
  let menu = null; const btnCc = node(); btnCc.parentNode = { insertBefore() {} };
  const de = doc.dispatchEvent; doc.dispatchEvent = (e) => { if (e.type === 'vl-dub-cmd' && JSON.parse(e.detail).cmd === 'load') setT(() => de({ type: 'vl-dub-data', detail: JSON.stringify({ videoId: 'vid', status: 'ok', body: loop ? shortCap(loop) : cap, title: 't' }) }), 300); return de(e); };
  // máy chủ TTS: từng câu một
  let free = 0;
  const server = (text, cb) => {
    const dur = text.length / cps, i = log.reqs.length; free = Math.max(free, T) + dur * rtf * 1000 + 100; log.reqs.push({ at: T, done: free, dur, text });
    const bad = fail && fail(i); setT(() => cb(bad || { ok: true, b64: String(dur), type: 'audio/wav' }), free - T);
  };
  const chrome = { runtime: { id: 'x', lastError: null,
    sendMessage: (m) => new Promise((done) => { if (m.type === 'dubTts') server(m.text, done); else done({}); }),
    connect: () => { const f = [], p = { onMessage: { addListener: (x) => f.push(x) }, onDisconnect: { addListener() {} }, disconnect() { p.dead = true; }, postMessage: (m) => { const t = []; log.short = m.short; log.asks.push([Math.round(T), m.items.map((x) => x.id).join()]); if (log.asks.length <= badAi) return setT(() => f.forEach((x) => x({ kind: 'done', result: { ok: false, code: 'server', error: 'AI lỗi.' } })), 800); m.items.forEach((it, i) => setT(() => { if (p.dead) return; if (skip.includes(it.id)) log.skipped.push(T); else { const r = { id: it.id, vi: viText(it.id) || it.en }; t.push(r); f.forEach((x) => x({ kind: 'part', t: [r] })); } if (i === m.items.length - 1) f.forEach((x) => x({ kind: 'done', result: { ok: true, t } })); }, aiMs + aiLine * (i + 1))); } }; return p; } },
    storage: { onChanged: { addListener() {} }, local: { get: async () => ({ settings: { dubVoice: 'tts', dubOrigVolume: 15, dubMaxRate: 1.4, ...settings }, aiCaps: { llm: true, tts: true, ttsRev: 1 } }) } } };
  class Audio { constructor(u) { this.dur = Number(u); this.rate = 1; this.currentTime = 0; } set playbackRate(x) { this.rate = x; } get playbackRate() { return this.rate; } play() { log.clips++; log.speech.push(ct); this.id = setT(() => { this.on = 1; if (this.onplaying) this.onplaying(); this.id = setT(() => this.onended && this.onended(), ((this.dur - this.currentTime) / this.rate) * 1000); }, 40); return Promise.resolve(); } pause() { clr(this.id); } removeAttribute() {} }
  let cur = 0;
  const w = { ...evs(), document: doc, location: shorts ? { pathname: '/shorts/vid', search: '' } : { pathname: '/watch', search: '?v=vid' }, URLSearchParams, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o.detail; } }, Date: FDate, performance: { now: () => T }, setTimeout: (f, ms) => setT(f, ms), clearTimeout: clr, setInterval: (f, ms) => setT(f, ms, ms), clearInterval: clr, console, chrome, Audio,
    URL: { createObjectURL: (b) => b.d, revokeObjectURL() {} }, Blob: class { constructor(a) { this.d = a[0].d; } }, OfflineAudioContext: class { decodeAudioData(b) { return Promise.resolve({ getChannelData: () => b }); } },
    VLUI: { close() {} }, MutationObserver: class { observe() {} disconnect() {} },
    SIM: { voice: edge ? { name: 'e' } : null, menu: (o) => { menu = o; return { paint() {}, close() {}, top: 0 }; } },
    SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } },
    speechSynthesis: { speak: (u) => { log.edge++; sync(); log.speech.push(ct); cur = setT(() => { speaking = true; u.onstart(); cur = setT(() => { speaking = false; u.onend(); }, (u.text.length / 15 / u.rate) * 1000); }, 300); }, cancel: () => { speaking = false; clr(cur); } } };
  w.window = w.top = w.globalThis = w; vm.createContext(w);
  vm.runInContext(src, w);
  menu.rows.find((r) => r.id === row).run(true);
  const t0 = T; let steps = 0, sought = false, pressed = false;
  while ((loop ? log.loops < 2 && !(leaveAt && T - t0 > leaveAt + 20000) : v.currentTime < sec) && T - t0 < sec * 8000) {
    q.sort((a, b) => a.at - b.at || a.id - b.id); const e = q.shift(); if (!e) break;
    T = e.at; if (e.every) q.push({ ...e, at: T + e.every }); e.fn();
    for (let i = 0; i < 12; i++) await null;
    if (++steps % 500 === 0) await new Promise((r) => setImmediate(r));
    if (playAt && !pressed && paused && T - log.holds.at(-1).t0 > playAt) { pressed = true; v.play(); }
    if (pauseAt && !paused && v.currentTime >= pauseAt) { pauseAt = 0; v.pause(); ve.dispatchEvent({ type: 'pause' }); setT(() => { v.play(); }, 5000); }
    if (leaveAt && !log.left && v.currentTime >= leaveAt / 1000) { log.left = { asks: log.asks.length, edge: log.edge, vol: 0 }; doc.dispatchEvent({ type: 'yt-navigate-start' }); w.location.pathname = '/shorts/vid2'; doc.dispatchEvent({ type: 'yt-navigate-finish' }); log.left.vol = v.volume; log.left.rate = v.playbackRate; }
    if (seekAt && !sought && v.currentTime >= seekAt) { sought = true; v.currentTime = seekTo; }
  }
  const h = log.holds.at(-1); if (h && !h.ms) h.ms = T - h.t0;
  return { holds: log.holds.map((x) => ({ at: +x.at.toFixed(1), ms: Math.round(x.ms) })), edge: log.edge, clips: log.clips, reqs: log.reqs, speech: log.speech, skipped: log.skipped, asks: log.asks, loops: log.loops, cutAtLoop: log.cutAtLoop, left: log.left, short: log.short, wall: (T - t0) / 1000, reached: v.currentTime };
}
module.exports = { sim, CORE };
if (require.main === module) (async () => {
  for (const edge of [false, true]) for (const rtf of [0.4, 0.7, 0.9, 1.1, 1.5, 2]) {
    const r = await sim({ rtf, edge }), big = r.holds.filter((h) => h.ms > 600);
    const gaps = big.map((h, i) => h.at - (i ? big[i - 1].at : 0));
    console.log(`edge=${edge ? 'có ' : 'ko '} rtf=${rtf} dừng ${big.length} lần, tổng ${(big.reduce((a, h) => a + h.ms, 0) / 1000).toFixed(0)}s, giữa hai lần ${big.length > 1 ? (gaps.slice(1).reduce((a, b) => a + b, 0) / (big.length - 1)).toFixed(1) + 's' : '-'}, Edge đọc thay ${r.edge}/${r.edge + r.clips}, tới ${r.reached.toFixed(0)}s`);
  }
})();

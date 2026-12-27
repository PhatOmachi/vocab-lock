/* Hỏi script chạy trong chính trang YouTube (hook.js). Trao đổi bằng CustomEvent, detail là chuỗi JSON */

export const HOOK = { cmd: 'vl-dub-cmd', data: 'vl-dub-data', audio: 'vl-dub-audio', cc: 'vl-dub-cc' };

const tell = (o) => document.dispatchEvent(new CustomEvent(HOOK.cmd, { detail: JSON.stringify(o) }));

/** Gửi lệnh rồi chờ tin khớp `mine`; hết giờ thì trả `late` */
function ask(cmd, { event, maxChars, mine, ms, late }) {
  return new Promise((resolve) => {
    const done = (r) => { clearTimeout(timer); document.removeEventListener(event, on); resolve(r); };
    const on = (e) => {
      let m = null;
      try { if (String(e.detail).length < maxChars) m = JSON.parse(e.detail); } catch (err) { return; }
      if (m && mine(m)) done(m);
    };
    const timer = setTimeout(() => done(late), ms);
    document.addEventListener(event, on);
    tell(cmd);
  });
}

/**
 * Phụ đề tiếng Anh: { status: ok | skipped | no-captions | no-english | timeout, kind, body, title, channel, live, asr }
 * skip: loại phụ đề không cần ('asr', 'manual'). Gặp loại đó thì trả 'skipped', không bật CC để lấy lời
 */
export const loadCaptions = (videoId, skip = []) => ask({ cmd: 'load', videoId, skip },
  { event: HOOK.data, maxChars: 6e6, mine: (m) => m.videoId === videoId, ms: 16000, late: { status: 'timeout' } });

let seq = 0;
/** Tiếng trình phát đã nạp, từ mốc from tới mốc to (ms): { status: ok | none, t0, t1, stop, b64 } */
export function fetchAudio(videoId, from, to) {
  const n = ++seq;
  return ask({ cmd: 'audio', videoId, n, from, to },
    { event: HOOK.audio, maxChars: 2e7, mine: (m) => m.n === n && m.videoId === videoId, ms: 3000, late: { status: 'none' } });
}

/** Bật, tắt phụ đề của YouTube (bỏ trống on thì chỉ hỏi). Trả true nếu sau đó đang bật. Dành cho Shorts, nơi không có nút CC */
export const nativeCaptions = (on) => ask({ cmd: 'cc', on }, { event: HOOK.cc, maxChars: 100, mine: () => true, ms: 1000, late: { on: false } }).then((r) => r.on);

/** Trả phụ đề của YouTube; on: bật hay tắt, bỏ trống thì như trước khi mình đụng vào */
export const restoreCc = (on) => tell({ cmd: 'restoreCc', on });

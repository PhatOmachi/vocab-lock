/* Phát một câu đã tạo sẵn ở máy chủ TTS */

/**
 * clip: { url, a, z } (giây; a–z là phần có tiếng)   pos: phát từ giây thứ mấy
 * on: start(); done(); failed(bị trình duyệt chặn?)
 * Trả { at: đang ở giây thứ mấy, volume, stop() }
 */
export function playClip(clip, { rate, volume, pos = clip.a, on }) {
  const audio = new Audio(clip.url), timers = [];
  let live = true, started = false;
  const later = (fn, ms) => timers.push(setTimeout(() => { if (live) fn(); }, ms));
  function close() {
    live = false;
    timers.forEach(clearTimeout);
    audio.pause();
    audio.removeAttribute('src');
  }
  const end = (fn) => (...args) => { if (live) { close(); fn(...args); } };
  const done = end(on.done), failed = end(on.failed);

  audio.defaultPlaybackRate = audio.playbackRate = rate; // trình duyệt giữ nguyên cao độ khi đổi tốc độ
  audio.volume = volume;
  audio.currentTime = pos;
  audio.onplaying = () => {
    if (started || !live) return;
    started = true;
    on.start();
    later(done, ((clip.z - pos) / rate) * 1000); // phần sau đó là khoảng lặng
  };
  audio.onended = () => done();
  audio.onerror = () => failed(false);
  later(() => { if (!started) failed(false); }, 4000);
  audio.play().catch((e) => failed(!!e && e.name === 'NotAllowedError'));

  return {
    get at() { return audio.currentTime; },
    set volume(x) { audio.volume = x; },
    stop: close
  };
}

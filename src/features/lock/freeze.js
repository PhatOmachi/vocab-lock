/* Giữ trang đứng yên khi khóa: không cuộn, video / nhạc tạm dừng rồi phát tiếp đúng những cái đang phát lúc trước */

const KEEP_MS = 700; // trang có thể tự phát lại hoặc gỡ giao diện của mình: kiểm tra lại đều đặn

export function createFreeze({ host, shouldPause }) {
  const pausedByUs = new Set();
  let timer = null, overflow = null;

  function pauseMedia(initial) {
    // Thoát toàn màn hình để màn hình hỏi không bị video che mất
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (!shouldPause()) return;
    for (const m of document.querySelectorAll('video, audio')) {
      try {
        if (m.paused) continue;
        // Chỉ nhớ media đang phát lúc bắt đầu khóa; video tự phát (autoplay) trong lúc khóa thì chỉ dừng, không phát lại
        if (initial) pausedByUs.add(m);
        m.pause();
      } catch (e) { /* bỏ qua */ }
    }
  }

  function resumeMedia() {
    const list = [...pausedByUs];
    pausedByUs.clear();
    if (!list.length) return;
    setTimeout(() => {
      for (const m of list) {
        // Bỏ qua nếu phần tử đã bị gỡ khỏi trang, đã phát lại hoặc đã hết
        if (!m.isConnected || !m.paused || m.ended) continue;
        try {
          const p = m.play();
          if (p && p.catch) p.catch(() => {});
        } catch (e) { /* bỏ qua */ }
      }
    }, 250);
  }

  return {
    start() {
      const de = document.documentElement;
      if (de && overflow === null) {
        overflow = [de.style.getPropertyValue('overflow'), de.style.getPropertyPriority('overflow')];
        de.style.setProperty('overflow', 'hidden', 'important');
      }
      pauseMedia(true);
      const a = document.activeElement;
      if (a && a !== host.el && a !== document.body && a.blur) a.blur();
      clearInterval(timer);
      timer = setInterval(() => { pauseMedia(false); host.mount(); }, KEEP_MS);
    },
    /** resume = false: sắp hiện câu hỏi khác nên chưa phát lại */
    stop({ resume = true } = {}) {
      clearInterval(timer);
      timer = null;
      const de = document.documentElement;
      if (de && overflow !== null) {
        if (overflow[0]) de.style.setProperty('overflow', overflow[0], overflow[1]);
        else de.style.removeProperty('overflow');
      }
      overflow = null;
      if (resume) resumeMedia();
    }
  };
}

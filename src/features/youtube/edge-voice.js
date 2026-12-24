/* Đọc một câu bằng giọng tiếng Việt của trình duyệt (Edge) và đo tốc độ thật của giọng đó */

import { CPS, innerStops, lastWordAt, PAUSE } from '../../core/dub/speech-plan.js';

const SLOW_MS = 2500, LOST_MS = 6000;

export function createEdgeVoice() {
  let cps = CPS; // ký tự / giây ở tốc độ 1
  let lag = 0.6; // từ lúc gọi tới lúc có tiếng (giây)

  return {
    get cps() { return cps; },
    get lag() { return lag; },

    /**
     * on: start(); slow(): chờ lâu chưa có tiếng; done(); broken(mã lỗi, đã nghe được chữ nào chưa)
     * Trả { tail: đang ở từ cuối, at: vị trí chữ đang đọc, stop() }
     */
    say(text, { voice, rate, volume, on }) {
      const utt = new SpeechSynthesisUtterance(text); // được giữ trong closure để trình duyệt không dọn mất giữa chừng
      utt.voice = voice;
      utt.lang = 'vi-VN';
      utt.rate = rate;
      utt.volume = volume;
      const askedAt = performance.now(), last = lastWordAt(text), timers = [];
      let live = true, started = 0, tail = false, ch = 0, firstWord = 0, lastWord = 0;

      const later = (fn, ms) => timers.push(setTimeout(() => { if (live) fn(); }, ms));
      function close() {
        live = false;
        timers.forEach(clearTimeout);
        speechSynthesis.cancel(); // tiếng đã dứt nhưng Edge báo 'end' trễ khoảng 1 giây: cắt luôn để đọc câu kế
      }
      function finish() {
        if (!live) return;
        close();
        const sec = ((lastWord - firstWord) / 1000) * rate - innerStops(text) * PAUSE;
        if (ch > 30 && sec > 1.2) cps = Math.min(20, Math.max(11, cps * 0.8 + (ch / sec) * 0.2));
        on.done();
      }
      function broken(code) {
        if (!live) return;
        close();
        on.broken(code, !!lastWord);
      }

      utt.onstart = () => {
        if (!live || started) return;
        started = performance.now();
        on.start();
        lag = lag * 0.7 + Math.min(1.5, (started - askedAt) / 1000) * 0.3;
        const est = (text.length / cps + (innerStops(text) + 1) * PAUSE) / rate;
        later(finish, est * 2200 + 4000); // phòng khi trình duyệt không báo gì nữa
      };
      utt.onboundary = (e) => {
        if (!live) return;
        lastWord = performance.now();
        if (!firstWord) firstWord = lastWord;
        ch = e.charIndex;
        if (ch >= last && !tail) {
          tail = true;
          later(finish, ((text.length - last) / cps / rate) * 1000 + 180);
        }
      };
      utt.onend = finish;
      utt.onerror = (e) => broken(e.error);
      later(() => { if (!started) on.slow(); }, SLOW_MS);
      later(() => { if (!started) broken('timeout'); }, LOST_MS);
      speechSynthesis.speak(utt);

      return {
        get tail() { return tail; },
        get at() { return ch; },
        stop: close
      };
    }
  };
}

/* Âm lượng và tốc độ của video. Phân biệt mức người xem chọn với mức mình tạm đặt trong lúc đọc, để trả lại đúng lúc tắt */

export function createVideoControl(v) {
  let volume = v.volume, setVolume = volume; // của người xem / vừa đặt
  let rate = v.playbackRate, setRate = rate;
  const same = (a, b, gap) => Math.abs(a - b) < gap;

  return {
    get now() { return v.currentTime * 1000; },
    /** Tốc độ người xem chọn */
    get rate() { return rate; },
    /** Âm lượng cho giọng đọc: to hơn tiếng gốc để nghe rõ */
    get voiceVolume() { return Math.min(1, volume * 2); },

    /** Tiếng gốc còn bao nhiêu phần (1 = như người xem đặt) */
    original(part = 1) {
      v.volume = Math.min(1, Math.max(0, volume * part));
      setVolume = v.volume;
    },
    /** Tạm đổi tốc độ hình; bỏ trống thì về tốc độ của người xem */
    speed(x = rate) {
      if (!same(v.playbackRate, x, 0.004)) v.playbackRate = x;
      setRate = v.playbackRate;
    },

    /** Sự kiện volumechange: true nếu là người xem chỉnh (lấy làm mức gốc mới) */
    volumeChanged() {
      if (same(v.volume, setVolume, 0.004)) return false;
      volume = setVolume = v.volume;
      return true;
    },
    /** Sự kiện ratechange */
    rateChanged() { if (!same(v.playbackRate, setRate, 0.005)) rate = setRate = v.playbackRate; },
    /** Hết quảng cáo: mức đang có là của người xem */
    adoptVolume() { volume = v.volume; },
    /** Trả lại như trước khi bật, trừ khi người xem vừa tự chỉnh */
    giveBack() {
      if (same(v.playbackRate, setRate, 0.005)) v.playbackRate = rate;
      if (same(v.volume, setVolume, 0.005)) v.volume = volume;
    }
  };
}

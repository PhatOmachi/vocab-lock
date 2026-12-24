/* Đọc mỗi câu nhanh chậm thế nào để giọng đi kịp hình */

export const CPS = 15;        // ký tự/giây của giọng Edge vi-VN ở 1x (đo 13,5–17,5)
export const PAUSE = 0.8;     // giây nghỉ của giọng giữa hai câu, cũng là khoảng hở khi chuyển đoạn
const MIN_VIDEO = 0.85; // video được chậm lại thấp nhất bao nhiêu lần tốc độ người xem chọn

/** Số chỗ nghỉ cuối câu nằm giữa đoạn */
export const innerStops = (vi) => (String(vi).trim().match(/[.?!…]+["'”’)]*\s+(?=\S)/g) || []).length;

/** Tốc độ giọng khi người xem tua nhanh video: nhanh theo, tối đa 2x */
const withVideo = (voice, rate) => (rate > 1 ? Math.min(2, voice * rate) : voice);

/**
 * Chọn tốc độ giọng và tốc độ video cho một đoạn.
 * win: giây video tới đoạn kế; late: giây thật đã trễ; rate: tốc độ người xem chọn.
 * need: số giây đọc ở 1x nếu đã biết (âm thanh tạo sẵn), không thì ước theo số chữ; gap: khoảng hở trước đoạn kế.
 * fixed: tốc độ đọc người dùng chọn, câu nào cũng đọc đúng mức đó; 0 = tự động, vừa thì 1x, thiếu thời gian thì nhanh dần tới maxRate.
 * Trả { voice, video, over } — over = số giây thật vẫn bị lố sau khi đã tăng/giảm hết mức.
 */
export function planSpeech({ vi, win, rate = 1, late = 0, cps = CPS, fixed = 0, maxRate = 1.4, gap = PAUSE, need = String(vi || '').length / cps + innerStops(vi) * PAUSE }) {
  const avail = Math.max(0.5, win / rate - Math.max(0, late) - gap);
  const voice = fixed ? withVideo(fixed, rate) : Math.min(withVideo(maxRate, rate), Math.max(1, need / avail));
  const left = need / voice;
  const video = left > avail * 1.02 ? rate * Math.max(MIN_VIDEO, avail / left) : rate;
  return { voice: Math.round(voice * 100) / 100, video: Math.round(video * 100) / 100, over: Math.max(0, left - avail * (rate / video)) };
}

/** Vị trí bắt đầu của từ cuối cùng có thể đọc được */
export function lastWordAt(vi) {
  const m = /[\p{L}\p{N}%$€£+]+[^\p{L}\p{N}\s]*\s*$/u.exec(String(vi || ''));
  return m ? m.index : 0;
}

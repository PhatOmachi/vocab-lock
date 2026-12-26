/* Lấy lời thoại tiếng Anh của video: phụ đề có sẵn, hoặc Deepgram nghe tiếng của video */

import { buildUnits, parseJson3 } from '../../core/dub/transcript.js';

export const NOT_ENGLISH = 'Video này không nói tiếng Anh nên chưa dịch được.';
const ASK_LISTEN = 'Video này không có phụ đề tiếng Anh. Cho Deepgram nghe tiếng video để dịch? Khoảng 0,3 USD cho mỗi giờ video, trừ vào tài khoản Deepgram của bạn.';

const fault = (text, opts = {}) => ({ fault: text, ...opts });

/** Loại phụ đề không dùng tới vì đã chọn cho Deepgram nghe: 'asr' = YouTube tự tạo, 'manual' = của kênh. source: cài đặt dubSource */
export const skipKinds = (source) => ({ auto: ['asr'], deepgram: ['asr', 'manual'] })[source] || [];
/** Video có phụ đề loại kind ('' = không có) thì nguồn này có phải nghe không */
export const listensTo = (source, kind) => !kind || skipKinds(source).includes(kind);

/**
 * captions: kết quả của loadCaptions   source: cài đặt dubSource   still(): phiên này còn chạy không
 * Trả { units, kind } | { listen: true, saved: phần đã nghe lần trước, kind: loại phụ đề để quay về khi không nghe được }
 *   | { fault, settings, retry } | null (người xem thôi)
 */
export async function readTranscript({ captions, source, videoId, canListen, send, confirm, still }) {
  const { status, live, asr, body, kind = '' } = captions;
  if (live) return fault('Chưa hỗ trợ video phát trực tiếp.');
  if (status === 'no-english' && asr) return fault(NOT_ENGLISH);
  if (status === 'skipped' || status === 'no-captions' || status === 'no-english') {
    if (!canListen) return fault('Video này không có phụ đề tiếng Anh. Nhập key Deepgram thì Vocab Lock nghe được tiếng của video.', { settings: 'dub' });
    const saved = ((await send({ type: 'dubHeard', videoId })) || {}).regions || [];
    if (!still()) return null;
    const agreed = source !== 'youtube' || saved.length; // tự chọn Deepgram trong cài đặt (có ghi giá) là đã đồng ý
    if (!agreed && !(await confirm(ASK_LISTEN, 'Nghe video', 'Thôi'))) return null;
    return { listen: true, saved, kind };
  }
  if (status !== 'ok') return fault('Không lấy được phụ đề. Tải lại trang rồi thử lại nhé.', { retry: true });
  const units = buildUnits(parseJson3(body));
  return units.length ? { units, kind } : fault('Phụ đề của video này không có lời thoại.');
}

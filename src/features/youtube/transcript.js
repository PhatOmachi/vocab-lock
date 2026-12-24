/* Lấy lời thoại tiếng Anh của video: phụ đề có sẵn, hoặc nghe bằng Deepgram khi không có */

import { buildUnits, parseJson3 } from '../../core/dub/transcript.js';

export const NOT_ENGLISH = 'Video này không nói tiếng Anh nên chưa dịch được.';
const ASK_LISTEN = 'Video này không có phụ đề tiếng Anh. Cho Deepgram nghe tiếng video để dịch? Khoảng 0,3 USD cho mỗi giờ video, trừ vào tài khoản Deepgram của bạn.';

const fault = (text, opts = {}) => ({ fault: text, ...opts });

/**
 * captions: kết quả của loadCaptions   still(): phiên này còn chạy không
 * Trả { units } | { listen: true, saved: phần đã nghe lần trước } | { fault, settings, retry } | null (người xem thôi)
 */
export async function readTranscript({ captions, videoId, canListen, send, confirm, still }) {
  const { status, live, asr, body } = captions;
  if (live) return fault('Chưa hỗ trợ video phát trực tiếp.');
  if (status === 'no-english' && asr) return fault(NOT_ENGLISH);
  if (status === 'no-captions' || status === 'no-english') {
    if (!canListen) return fault('Video này không có phụ đề tiếng Anh. Nhập key Deepgram thì Vocab Lock nghe được tiếng của video.', { settings: 'ai' });
    const saved = ((await send({ type: 'dubHeard', videoId })) || {}).regions || [];
    if (!still() || (!saved.length && !(await confirm(ASK_LISTEN, 'Nghe video', 'Thôi')))) return null;
    return { listen: true, saved };
  }
  if (status !== 'ok') return fault('Không lấy được phụ đề. Tải lại trang rồi thử lại nhé.', { retry: true });
  const units = buildUnits(parseJson3(body));
  return units.length ? { units } : fault('Phụ đề của video này không có lời thoại.');
}

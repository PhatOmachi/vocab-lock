/* Lấy lời thoại tiếng Anh của video: phụ đề có sẵn, hoặc cho Deepgram / máy chủ của người dùng nghe tiếng video */

import { buildUnits, parseJson3 } from '../../core/dub/transcript.js';

export const NOT_ENGLISH = 'Video này không nói tiếng Anh nên chưa dịch được.';
const ASK_LISTEN = 'Video này không có phụ đề tiếng Anh. Cho Deepgram nghe tiếng video để dịch? Khoảng 0,3 USD cho mỗi giờ video, trừ vào tài khoản Deepgram của bạn.';

/** Ai nghe tiếng video (cài đặt dubEar). ready(caps): dùng được chưa; missing: lời báo khi chưa; fix: cần làm gì; free: không tốn tiền nên khỏi hỏi trước */
export const EARS = {
  deepgram: { name: 'Deepgram', ready: (caps) => !!caps.deepgram, missing: 'Chưa có key Deepgram.', fix: 'Nhập key Deepgram hoặc đặt máy chủ nghe của bạn' },
  server: { name: 'Máy chủ của bạn', ready: (caps) => !!caps.stt, missing: 'Chưa cấu hình máy chủ nghe.', fix: 'Cấu hình xong máy chủ nghe', free: true }
};

/* ---------- dòng "Nguồn lời thoại" trong bảng VI: gộp dubSource với dubEar, chỉ có bên nghe đã cấu hình ---------- */

const readyEars = (caps) => Object.keys(EARS).filter((id) => EARS[id].ready(caps));

/** [[mã, chữ]]: phụ đề, Tự chọn, rồi từng bên nghe dùng được */
export function sourceOptions(caps) {
  const ears = readyEars(caps);
  return [['youtube', 'Phụ đề YouTube'], ...(ears.length ? [['auto', 'Tự chọn']] : []), ...ears.map((id) => [id, EARS[id].name])];
}
/** Mã đang dùng. Bên nghe chưa cấu hình thì thật ra vẫn đang dùng phụ đề */
export function sourceOf({ dubSource, dubEar }, caps) {
  if (dubSource === 'youtube' || !EARS[dubEar].ready(caps)) return 'youtube';
  return dubSource === 'auto' ? 'auto' : dubEar;
}
/** Chọn một mã thì đổi những cài đặt nào. Tự chọn dùng bên nghe chọn gần nhất */
export function sourcePatch(id, { dubEar }, caps) {
  if (id === 'youtube') return { dubSource: 'youtube' };
  if (id === 'auto') return { dubSource: 'auto', dubEar: EARS[dubEar].ready(caps) ? dubEar : readyEars(caps)[0] || dubEar };
  return { dubSource: 'listen', dubEar: id };
}
export function sourceHint(cfg, caps) {
  if (!readyEars(caps).length) return 'Thêm key Deepgram hoặc máy chủ nghe của bạn trong cài đặt thì chọn được ở đây, để nghe tiếng video thay phụ đề.';
  const { name } = EARS[sourcePatch('auto', cfg, caps).dubEar];
  return `Tự chọn: có phụ đề của kênh thì dùng, còn lại thì nghe bằng ${name}.${caps.deepgram ? ' Deepgram tốn khoảng 0,3 USD mỗi giờ video.' : ''}`;
}

const fault = (text, opts = {}) => ({ fault: text, ...opts });

/** Loại phụ đề không dùng tới vì đã chọn nghe tiếng video: 'asr' = YouTube tự tạo, 'manual' = của kênh. source: cài đặt dubSource */
export const skipKinds = (source) => ({ auto: ['asr'], listen: ['asr', 'manual'] })[source] || [];
/** Video có phụ đề loại kind ('' = không có) thì nguồn này có phải nghe không */
export const listensTo = (source, kind) => !kind || skipKinds(source).includes(kind);

/**
 * captions: kết quả của loadCaptions   source, ear: cài đặt dubSource, dubEar   still(): phiên này còn chạy không
 * Trả { units, kind } | { listen: true, by: ai nghe, saved: phần đã nghe lần trước, kind: loại phụ đề để quay về khi không nghe được }
 *   | { fault, settings, retry } | null (người xem thôi)
 */
export async function readTranscript({ captions, source, ear, videoId, canListen, send, confirm, still }) {
  const { status, live, asr, body, kind = '' } = captions;
  if (live) return fault('Chưa hỗ trợ video phát trực tiếp.');
  if (status === 'no-english' && asr) return fault(NOT_ENGLISH);
  if (status === 'skipped' || status === 'no-captions' || status === 'no-english') {
    if (!canListen) return fault(`Video này không có phụ đề tiếng Anh. ${EARS[ear].fix} thì Vocab Lock nghe được tiếng của video.`, { settings: 'dub' });
    const { by, regions: saved = [] } = (await send({ type: 'dubHeard', videoId })) || {};
    if (!still()) return null;
    const agreed = EARS[ear].free || source !== 'youtube' || saved.length; // tự chọn nguồn này trong cài đặt (có ghi giá) là đã đồng ý
    if (!agreed && !(await confirm(ASK_LISTEN, 'Nghe video', 'Thôi'))) return null;
    return { listen: true, by, saved, kind };
  }
  if (status !== 'ok') return fault('Không lấy được phụ đề. Tải lại trang rồi thử lại nhé.', { retry: true });
  const units = buildUnits(parseJson3(body));
  return units.length ? { units, kind } : fault('Phụ đề của video này không có lời thoại.');
}

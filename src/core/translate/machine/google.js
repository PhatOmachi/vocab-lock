/* Google Dịch miễn phí (endpoint gtx, không cần key). Chỉ lấy bản dịch chính: phần từ điển của gtx xếp theo ABC nên bỏ. */

import { cleanLayout } from '../../util/text.js';

export const createGoogle = ({ fetch }) => ({
  id: 'google',
  name: 'Google Dịch',
  ready: async () => true,
  async translate(text) {
    const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=vi&dt=t&q='
      + encodeURIComponent(text);
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`Google Dịch lỗi ${res.status}`);
    const j = await res.json();
    const vi = cleanLayout((Array.isArray(j && j[0]) ? j[0] : []).map((seg) => (seg && seg[0]) || '').join(''), 4000);
    if (!vi) throw new Error('Google Dịch không trả về nghĩa.');
    return vi;
  }
});

/* Microsoft Translator (Azure, gói F0 miễn phí 2 triệu ký tự/tháng) */

import { AppError } from '../../net/http.js';
import { clean } from '../../util/text.js';

const MS_BASE = 'https://api.cognitive.microsofttranslator.com/';

function msHeaders(key, region) {
  const h = { 'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'application/json' };
  if (region) h['Ocp-Apim-Subscription-Region'] = region; // resource "Global" thì không cần
  return h;
}

export function createMicrosoft({ http, secrets }) {
  async function msPost(path, text, key, region, ms = 6000) {
    let res;
    try {
      res = await http(MS_BASE + path, { method: 'POST', headers: msHeaders(key, region), body: JSON.stringify([{ Text: text }]) }, ms);
    } catch (e) {
      if (e instanceof AppError) throw e;
      throw new AppError('network', 'Không kết nối được tới Microsoft Translator.');
    }
    if (res.status === 401) throw new AppError('auth', 'Key Microsoft Translator không hợp lệ (hoặc sai region).');
    if (res.status === 403) throw new AppError('auth', 'Microsoft Translator từ chối: hết hạn mức miễn phí hoặc sai region.');
    if (res.status === 429) throw new AppError('rate', 'Microsoft Translator đang giới hạn lượt gọi.');
    if (!res.ok) throw new AppError('http', `Microsoft Translator lỗi ${res.status}.`);
    return res.json();
  }

  return {
    id: 'microsoft',
    name: 'Microsoft Translator',
    ready: async () => !!(await secrets.get()).msKey,

    /** Dịch thử để biết key dùng được */
    async test(key, region) {
      const j = await msPost('translate?api-version=3.0&from=en&to=vi', 'hello', key, region, 12000);
      if (!(j && j[0] && j[0].translations && j[0].translations[0])) throw new AppError('http', 'Microsoft Translator trả về dữ liệu lạ.');
    },

    /** Từ/cụm ngắn: tra thêm từ điển để có các nghĩa hay gặp; tra từ điển lỗi thì vẫn dùng bản dịch chính */
    async translate(text) {
      const { msKey: key, msRegion: region } = await secrets.get();
      const short = text.split(/\s+/).length <= 4;
      const [tr, dict] = await Promise.all([
        msPost('translate?api-version=3.0&to=vi', text, key, region),
        short ? msPost('dictionary/lookup?api-version=3.0&from=en&to=vi', text, key, region).catch(() => null) : null
      ]);
      const main = clean(tr && tr[0] && tr[0].translations && tr[0].translations[0] && tr[0].translations[0].text, 4000);
      const terms = [];
      // Bản dịch chính giữ nguyên độ dài (câu/đoạn dài), chỉ nghĩa từ điển mới cắt ngắn
      const push = (t, max = 200) => {
        const v = clean(t, max);
        if (v && !terms.some((x) => x.toLowerCase() === v.toLowerCase())) terms.push(v);
      };
      push(main, 4000);
      const entries = (dict && dict[0] && Array.isArray(dict[0].translations) ? dict[0].translations : [])
        .filter((e) => e && e.displayTarget && (e.confidence || 0) >= 0.05)
        .sort((a, b) => (b.confidence || 0) - (a.confidence || 0));
      for (const e of entries) if (terms.length < 3) push(e.displayTarget);
      const vi = clean(terms.join(', '), 4000);
      if (!vi) throw new AppError('http', 'Microsoft Translator không trả về nghĩa.');
      return vi;
    }
  };
}

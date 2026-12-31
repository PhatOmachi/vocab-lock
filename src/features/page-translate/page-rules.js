/* Quy tắc "nội dung chính nằm ở đâu" theo từng trang: có sẵn, và do người dùng nhớ lại */

import { SITE_RULES } from '../../core/page/site-rules.js';
import { toArray } from '../../core/util/array.js';
import { matchRule } from './main-content.js';

export function createPageRules(storage) {
  const saved = async () => {
    const { pageRules } = await storage.get('pageRules');
    return Array.isArray(pageRules) ? pageRules : [];
  };
  return {
    /** Quy tắc của người dùng được ưu tiên hơn quy tắc có sẵn */
    find: async () => matchRule([...(await saved()), ...SITE_RULES], location, document),
    /** Nhớ vùng nội dung của trang này, thay cho lần nhớ trước */
    async remember(selector) {
      const { host } = location;
      const rule = { id: 'user-' + host, match: { host }, root: selector, blocks: null, dynamic: true, source: 'user' };
      const sameHost = (r) => r.source === 'user' && r.match && toArray(r.match.host).some((x) => String(x).toLowerCase() === host.toLowerCase());
      const others = (await saved()).filter((r) => !(r && (r.id === rule.id || sameHost(r))));
      await storage.set({ pageRules: [...others, rule] });
    }
  };
}

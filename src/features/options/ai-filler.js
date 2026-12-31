/* Nhờ AI điền các ô còn trống cho nhiều từ, lần lượt từng từ. Mỗi lúc chỉ chạy một việc */

import { fillBlanks } from '../../core/words/word.js';
import { $ } from '../../ui/static-page.js';

const FATAL = ['auth', 'no-key', 'quota', 'config']; // sai key / hết lượt: gọi tiếp cũng vô ích
const needsHelp = (w) => ['vi', 'pos', 'reading', 'example'].some((k) => !w[k]);

export function createAiFiller({ state, send }) {
  let job = null;
  return {
    get busy() { return !!job; },
    stop() { if (job) job.stopped = true; },
    /**
     * Sửa thẳng vào items. Dòng tiến độ hiện ở #<box> (ẩn khi xong)
     * Trả { total, filled: các từ đã điền, failed, stopped, error }
     */
    async run(items, box) {
      job = { stopped: false };
      const mine = job, todo = items.filter(needsHelp), filled = [];
      let failed = 0, error = '';
      const progress = (text) => { $(`#${box}`).hidden = !text; $(`#${box}Text`).textContent = text; };
      for (const [i, it] of todo.entries()) {
        if (mine.stopped) break;
        progress(`${state.caps.llmName} đang điền ${i + 1}/${todo.length}: ${it.en}`);
        const r = await send({ type: 'aiFill', en: it.en, context: it.context || '' });
        if (r && r.ok) { filled.push(fillBlanks(it, r)); continue; }
        failed++;
        error = (r && r.error) || 'lỗi không rõ';
        if (r && FATAL.includes(r.code)) break;
      }
      progress('');
      job = null;
      return { total: todo.length, filled, failed, stopped: mine.stopped, error };
    }
  };
}

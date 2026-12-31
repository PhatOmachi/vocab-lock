/* Trang Quản lý. Mỗi mục là một module; file này chỉ ghép chúng lại và chuyển mục */

import { $, $$, drawIcons } from '../../ui/static-page.js';
import { createAi } from './ai.js';
import { createBackupPanel } from './backup.js';
import { createBulkAdd } from './bulk-add.js';
import { createDub } from './dub.js';
import { createGeneral } from './general.js';
import { createFlags } from './parts.js';
import { createShortcuts } from './shortcuts.js';
import { createState } from './state.js';
import { createTranslate } from './translate.js';
import { createWords } from './words.js';

/** Mục đang xem nằm sau dấu # của địa chỉ */
function startRouter() {
  const items = $$('.nav-item'), pages = $$('.page');
  function show() {
    const wanted = location.hash.slice(1), page = items.some((n) => n.dataset.page === wanted) ? wanted : 'words';
    for (const p of pages) p.hidden = p.id !== `page-${page}`;
    for (const n of items) n.classList.toggle('active', n.dataset.page === page);
    window.scrollTo(0, 0);
  }
  for (const n of items) n.addEventListener('click', () => { location.hash = n.dataset.page; });
  window.addEventListener('hashchange', show);
  $('#goBulk').addEventListener('click', () => {
    location.hash = 'sync';
    setTimeout(() => { $('#bulk').focus(); $('#bulkTitle').scrollIntoView({ block: 'center' }); }, 50); // chờ mục mới hiện ra
  });
  show();
}

/**
 * client: cổng tới lõi. findVoice(tên): giọng tiếng Việt của trình duyệt
 * browser: { shortcuts(), openShortcutSettings(), fonts() }
 */
export function createOptions({ client, browser, findVoice }) {
  drawIcons();
  startRouter();
  const flag = createFlags($('#flags'));
  const state = createState({ client, flag });
  const ctx = { client, send: client.send, state, flag, browser, findVoice };

  const words = createWords(ctx);
  createBackupPanel(ctx, words);
  state.start([words, createGeneral(ctx), createAi(ctx), createTranslate(ctx), createDub(ctx), createShortcuts(ctx), createBulkAdd(ctx)]);
}

/* Dịch trang: chỉ nạp vào tab khi người dùng bật lần đầu */

import { createPageTranslate } from '../features/page-translate/page-translate.js';
import pageCss from '../features/page-translate/page.css';
import panelCss from '../features/page-translate/panel.css';
import { createChromeClient } from '../platform/chrome/client.js';
import { onRetire } from '../ui/instance.js';
import { createShadowHost } from '../ui/shadow-host.js';

function start() {
  const client = createChromeClient();
  // Shadow root đóng: trang không đọc được bản dịch và thanh công cụ. Nằm dưới màn hình khóa một bậc
  const host = createShadowHost({ css: panelCss, tag: 'vocab-lock-pt', id: 'vl-pt-host', zIndex: 2147483646, mode: 'closed', onTop: () => true });
  const page = createPageTranslate({ client, host, pageCss });

  const escEvent = 'vl-pt-esc-' + client.id;
  document.addEventListener(escEvent, page.escape);
  const off = [
    () => document.removeEventListener(escEvent, page.escape),
    client.storage.watch((changes) => { if (changes.pendingQuiz) page.lock(!!changes.pendingQuiz.newValue); }),
    client.onMessage((m) => { if (m.type !== 'ptToggle') return false; page.toggle(); return true; })
  ];
  const teardown = () => {
    page.remove();
    for (const stop of off.splice(0)) stop();
    window.__vlPT = null;
  };
  off.push(onRetire(client.id, teardown), client.onLost(teardown));
  // Cờ báo tab này đã nạp (xem togglePageTranslate)
  window.__vlPT = page;
}

if (!window.__vlPT) start();

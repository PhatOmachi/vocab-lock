/* Trang ẩn: phát âm thanh và thu âm thay cho service worker */

import { serveOffscreen } from '../platform/chrome/offscreen-page.js';
import { createWebPlayer } from '../platform/web/player.js';
import { createWebRecorder } from '../platform/web/recorder.js';

serveOffscreen({ player: createWebPlayer(), recorder: createWebRecorder() });

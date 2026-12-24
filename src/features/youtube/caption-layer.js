/* Phụ đề trên màn hình, và tra nghĩa ngay trên đó: đưa chuột vào một từ, kéo chuột qua nhiều từ, hoặc Alt + W (cả dòng)
   thì dừng video và mở hộp dịch nhanh. Rời chuột (tra một từ) hoặc bấm ra ngoài (tra cụm từ) thì phát tiếp. */

import { barePhrase, bareWord } from '../../core/dub/caption-lines.js';
import { createCaption } from './caption.js';
import { hideNativeCaptions, player, swallowVideoClick } from './page.js';

const DWELL = 180;         // chuột ở trên một từ bao lâu (ms) thì tra; lướt ngang qua thì không
const LEAVE = 450;         // rời cả từ lẫn hộp dịch bao lâu (ms) thì phát tiếp
const GONE = 200;          // giữa hai hộp có một thoáng chưa có gì mở

/**
 * v: thẻ video   dictionary: hộp dịch nhanh { quick(chữ, câu, chỗ đặt), close(), mode, host, caption }
 * canOpen(): lúc này có được dừng video để tra không
 * onFreeze(): sắp dừng video để tra   onThaw(phát tiếp?): tra xong   onEmpty(): Alt + W khi không có lời nào
 */
export function createCaptionLayer({ v, dictionary, canOpen, onFreeze, onThaw, onEmpty, onSize }) {
  let dwell = 0, shown = null;
  // Lượt tra đang mở. pin: cụm từ chủ động chọn, hộp ở lại; down: đang giữ chuột; out / gone: mốc rời chuột / hết hộp
  let look = null;

  const ready = () => canOpen() && dictionary.mode !== 'more';
  const pinned = () => !!look && look.pin && !!dictionary.mode;
  const near = (path) => path.includes(cap.host) || (!!dictionary.host && path.includes(dictionary.host));

  const cap = createCaption({
    player: player(),
    onWord(w) { clearTimeout(dwell); dwell = setTimeout(() => { if (!pinned()) open([w]); }, DWELL); },
    onLeave() { clearTimeout(dwell); },
    onPress() { // dừng hình ngay từ lúc nhấn, để dòng chữ đứng yên mà kéo
      clearTimeout(dwell);
      if (!ready()) return false;
      freeze();
      look.drag = true;
      return true;
    },
    onPick(els, done) {
      if (!look) return;
      if (!done) { dictionary.close(); cap.look(els); return; }
      look.drag = false;
      open(els, els.length > 1);
    },
    onSize
  });
  const showNative = hideNativeCaptions();

  function freeze() {
    if (look) return;
    look = { els: [], pin: false, drag: false, down: false, resume: !v.paused, out: 0, gone: 0 };
    onFreeze();
    if (look.resume) v.pause();
  }

  /** Tra các từ liền nhau trên dòng phụ đề, kèm cả câu làm ngữ cảnh */
  function open(els, pin = false) {
    if (!ready() || !els.length || !els[0].isConnected) return;
    if (look && dictionary.mode && look.els.length === els.length && look.els[0] === els[0]) return;
    const text = (pin ? barePhrase : bareWord)(els.map((w) => w.textContent).join(' '));
    if (!text) { if (look && !dictionary.mode) end(); return; }
    freeze();
    Object.assign(look, { els, pin, out: 0, gone: 0 });
    cap.look(els);
    dictionary.quick(text, shown ? shown.unit.en : '', cap.rect(els));
  }

  function end() {
    const { resume } = look;
    look = null;
    dictionary.close();
    cap.look(null);
    onThaw(resume);
  }

  /** Alt + W khi không bôi đen gì: dịch cả dòng đang hiện. Đang tra một cụm từ thì để yên cụm đó */
  function openLine() {
    if (!ready() || pinned()) return;
    if (shown) open(cap.words, true); else onEmpty();
  }

  /* ----- Chuột đang ở đâu so với từ đang tra và hộp dịch ----- */
  function onMove(e) {
    if (!look) return;
    look.out = near(e.type === 'mousemove' ? e.composedPath() : []) ? 0 : look.out || Date.now();
  }
  /** Đang giữ chuột thì khoan phát tiếp: phát rồi cú bấm lên hình mới tới nơi thì video lại dừng */
  function onButton(e) { if (look && !e.button) look.down = e.type === 'mousedown'; }
  function onClick(e) {
    if (!look || !look.pin || dictionary.mode === 'more' || near(e.composedPath())) return;
    swallowVideoClick(e);
    end();
  }
  const listeners = [[document, 'mousemove', onMove], [document, 'click', onClick], [document, 'mousedown', onButton], [document, 'mouseup', onButton]];
  for (const [target, type, fn] of listeners) target.addEventListener(type, fn, true);
  document.documentElement.addEventListener('mouseleave', onMove);
  dictionary.onLine(openLine);

  return {
    get looking() { return !!look; },
    /** Mép trên của phụ đề, tính từ đáy trình phát */
    get top() { return cap.top; },
    style: (cfg) => cap.style(cfg),
    /** Đang tra từ thì giữ nguyên dòng */
    show(line, vi) {
      if (look) return;
      shown = line;
      cap.show(line, vi);
    },
    /** Đã tra xong chưa: rời chuột khỏi từ và hộp dịch, hoặc tự đóng hộp. Đang xem Chi tiết / lưu từ thì cứ chờ */
    settle() {
      const { mode } = dictionary, now = Date.now();
      look.gone = mode ? 0 : look.gone || now;
      if (mode === 'more' || look.drag || look.down) return false;
      if (mode ? look.pin || !look.out || now - look.out < LEAVE : now - look.gone < GONE) return false;
      end();
      return true;
    },
    /** Thôi tra. resume: ghi đè việc có phát tiếp hay không */
    end({ resume } = {}) {
      if (!look) return;
      if (resume !== undefined) look.resume = resume;
      end();
    },
    resumeAfter() { if (look) look.resume = true; },
    /** Gỡ hết. Trả true nếu video đang dừng chỉ vì tra từ */
    remove() {
      clearTimeout(dwell);
      dictionary.onLine(null);
      for (const [target, type, fn] of listeners) target.removeEventListener(type, fn, true);
      document.documentElement.removeEventListener('mouseleave', onMove);
      if (look) dictionary.close();
      cap.remove();
      showNative();
      return !!look && look.resume;
    }
  };
}

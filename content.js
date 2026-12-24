/* Vocab Lock – content script: màn hình khóa hỏi từ + hộp lưu từ nhanh (giao diện kiểu Atlassian) */
(() => {
  if (window.top !== window) return;

  // Nếu extension vừa reload, bản cũ (mồ côi) vẫn còn trên trang -> báo nó tự tắt
  const TEARDOWN_EVT = 'vocab-lock-teardown-' + chrome.runtime.id;
  try { document.dispatchEvent(new CustomEvent(TEARDOWN_EVT)); } catch (e) {}

  // Sự kiện bị chặn khi đang khóa (chặn ở pha capture của window, trước script của trang)
  const BLOCKED = ['keydown', 'keyup', 'keypress', 'beforeinput', 'input', 'paste', 'cut', 'copy',
    'wheel', 'mousedown', 'mouseup', 'click', 'dblclick', 'auxclick', 'contextmenu',
    'pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'dragstart', 'drop', 'focusin', 'submit'];
  // Sự kiện phát sinh bên trong UI của mình thì không cho lọt ra trang (tránh phím tắt của Facebook...)
  const STOP_INSIDE = ['keydown', 'keyup', 'keypress', 'beforeinput', 'input', 'paste', 'cut', 'copy',
    'wheel', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu',
    'pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'focusin', 'focusout'];

  /* Token màu theo Atlassian Design System (sáng + tối) */
  const CSS = `
:host{all:initial;
  --text:#172B4D;--text-subtle:#44546F;--text-subtlest:#626F86;--text-disabled:#091E424F;--text-inverse:#FFFFFF;
  --surface:#FFFFFF;--surface-sunken:#F7F8F9;--surface-overlay:#FFFFFF;--surface-hovered:#F1F2F4;
  --input:#FFFFFF;--input-hovered:#F7F8F9;
  --neutral:#091E420F;--neutral-hovered:#091E4224;--neutral-pressed:#091E424F;
  --brand:#0C66E4;--brand-hovered:#0055CC;--brand-pressed:#09326C;
  --border:#091E4224;--border-input:#8590A2;--border-focused:#388BFF;
  --success-text:#216E4E;--success-bg:#DCFFF1;--success-bold:#1F845A;--success-icon:#22A06B;
  --danger-text:#AE2E24;--danger-bg:#FFECEB;--danger-bold:#C9372C;--danger-icon:#C9372C;
  --info-text:#0055CC;--info-bg:#E9F2FF;--info-icon:#1D7AFC;
  --disc-text:#5E4DB2;--disc-bg:#F3F0FF;--disc-bg-hovered:#DFD8FD;--disc-icon:#8270DB;
  --blanket:#091E427D;
  --shadow-overlay:0 8px 12px #091E4226,0 0 1px #091E424F}
@media (prefers-color-scheme:dark){:host{
  --text:#B6C2CF;--text-subtle:#9FADBC;--text-subtlest:#8C9BAB;--text-disabled:#BFDBF847;--text-inverse:#1D2125;
  --surface:#22272B;--surface-sunken:#161A1D;--surface-overlay:#282E33;--surface-hovered:#2C333A;
  --input:#22272B;--input-hovered:#282E33;
  --neutral:#A1BDD914;--neutral-hovered:#A6C5E229;--neutral-pressed:#BFDBF847;
  --brand:#579DFF;--brand-hovered:#85B8FF;--brand-pressed:#CCE0FF;
  --border:#A6C5E229;--border-input:#738496;--border-focused:#85B8FF;
  --success-text:#7EE2B8;--success-bg:#164B35;--success-bold:#4BCE97;--success-icon:#2ABB7F;
  --danger-text:#FD9891;--danger-bg:#5D1F1A;--danger-bold:#F87168;--danger-icon:#E2483D;
  --info-text:#85B8FF;--info-bg:#09326C;--info-icon:#388BFF;
  --disc-text:#B8ACF6;--disc-bg:#352C63;--disc-bg-hovered:#44368B;--disc-icon:#8F7EE7;
  --blanket:#10121499;
  --shadow-overlay:0 0 0 1px #39424A,0 8px 12px #0304045C,0 0 1px 1px #03040480}}
*{box-sizing:border-box;font-family:"Atlassian Sans",ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",Ubuntu,system-ui,"Helvetica Neue",sans-serif;
  -webkit-font-smoothing:antialiased}
[hidden]{display:none!important}
.ic{flex:none;display:block}
.blanket{position:fixed;inset:0;pointer-events:auto;display:flex;align-items:center;justify-content:center;padding:16px;
  background:var(--blanket);animation:fade .15s ease}
.modal{width:min(480px,100%);max-height:calc(100vh - 32px);overflow:auto;background:var(--surface-overlay);color:var(--text);
  border-radius:8px;box-shadow:var(--shadow-overlay);display:flex;flex-direction:column;font-size:14px;line-height:20px;
  animation:rise .2s cubic-bezier(.15,1,.3,1)}
.mhead{display:flex;align-items:center;gap:8px;padding:24px 24px 2px}
.mtitle{margin:0;font-size:20px;line-height:24px;font-weight:600;color:var(--text)}
.lockinfo{margin-left:auto;display:inline-flex;align-items:center;gap:4px;font-size:12px;line-height:16px;color:var(--text-subtlest)}
.mbody{padding:16px 24px 2px}
.mfoot{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:20px 24px 24px}
.mfoot .left{margin-right:auto;font-size:12px;line-height:16px;color:var(--text-subtlest)}
.lz{display:inline-flex;align-items:center;font-size:11px;line-height:16px;font-weight:700;text-transform:uppercase;letter-spacing:.01em;
  padding:0 4px;border-radius:3px;background:var(--neutral);color:var(--text-subtle);white-space:nowrap}
.lz.info{background:var(--info-bg);color:var(--info-text)}
.lz.success{background:var(--success-bg);color:var(--success-text)}
.lz.discovery{background:var(--disc-bg);color:var(--disc-text)}
.wordcard{background:var(--surface-sunken);border-radius:6px;padding:20px 16px 16px;text-align:center;margin-bottom:16px}
.prompt{font-size:12px;line-height:16px;font-weight:600;color:var(--text-subtlest);text-transform:uppercase;letter-spacing:.03em;margin-bottom:8px}
.word{font-size:28px;line-height:32px;font-weight:600;color:var(--text);word-break:break-word}
.word.vi{font-size:22px;line-height:28px}
.word.small{font-size:24px;line-height:28px}
.meta{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;margin-top:6px;font-size:12px;line-height:16px;color:var(--text-subtle)}
.meta .note-text{white-space:pre-line;max-width:100%}
.pron{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:6px;min-height:28px;flex-wrap:wrap}
.ipa{font-family:"Segoe UI","Lucida Sans Unicode","DejaVu Sans","Arial Unicode MS",sans-serif;font-size:14px;color:var(--text-subtle)}
.ipa:empty::before{content:attr(data-empty);font-size:12px;color:var(--text-subtlest)}
.reading{font-size:12px;color:var(--text-subtlest)}
.spk{width:28px;height:28px;flex:none;border:0;border-radius:50%;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;
  background:var(--neutral);color:var(--text-subtle)}
.spk:hover{background:var(--neutral-hovered)}
.spk.playing{background:var(--brand);color:var(--text-inverse);animation:pulse .8s ease}
.spk:disabled{opacity:.4;cursor:default}
.sentence{font-size:18px;line-height:28px;color:var(--text);margin:4px 0}
.blank{display:inline-block;min-width:72px;border-bottom:2px solid var(--brand);margin:0 4px;height:22px;vertical-align:baseline}
.trans{font-size:12px;line-height:16px;color:var(--text-subtlest);font-style:italic;margin-top:6px}
.field{margin-bottom:4px}
.flabel{display:block;font-size:12px;line-height:16px;font-weight:600;color:var(--text-subtle);margin-bottom:4px}
.flabel .optional{font-weight:400;color:var(--text-subtlest)}
.tf{display:flex;align-items:center;min-height:40px;border:1px solid var(--border-input);border-radius:3px;background:var(--input);
  transition:background .2s,border-color .2s,box-shadow .2s}
.tf:hover{background:var(--input-hovered)}
.tf:focus-within{background:var(--input);border-color:var(--border-focused);box-shadow:inset 0 0 0 1px var(--border-focused)}
.tf.invalid{border-color:var(--danger-bold);box-shadow:inset 0 0 0 1px var(--danger-bold)}
.tf input,.tf textarea{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--text);font-size:14px;line-height:20px;padding:8px 6px 8px 8px}
.tf textarea{resize:none;align-self:stretch;min-height:56px;max-height:160px;overflow-y:auto;font-family:inherit}
.tf input::placeholder,.tf textarea::placeholder{color:var(--text-subtlest)}
.tf .ibtn{margin-right:4px}
.helper{font-size:12px;line-height:16px;color:var(--text-subtlest);margin-top:4px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 12px;border:0;border-radius:3px;
  font-size:14px;font-weight:500;line-height:20px;cursor:pointer;white-space:nowrap;background:var(--neutral);color:var(--text-subtle);
  transition:background .1s}
.btn:hover{background:var(--neutral-hovered);color:var(--text)}
.btn:active{background:var(--neutral-pressed)}
.btn.primary{background:var(--brand);color:var(--text-inverse)}
.btn.primary:hover{background:var(--brand-hovered)}
.btn.primary:active{background:var(--brand-pressed)}
.btn.subtle{background:transparent}
.btn.subtle:hover{background:var(--neutral)}
.btn.discovery{background:var(--disc-bg);color:var(--disc-text)}
.btn.discovery:hover{background:var(--disc-bg-hovered)}
.btn:disabled{background:var(--neutral);color:var(--text-disabled);cursor:not-allowed}
.btn:focus-visible,.ibtn:focus-visible,.spk:focus-visible,.opt:focus-visible,.mic-big:focus-visible{outline:2px solid var(--border-focused);outline-offset:2px}
.ibtn{width:32px;height:32px;flex:none;border:0;border-radius:3px;background:transparent;color:var(--text-subtle);cursor:pointer;
  display:inline-flex;align-items:center;justify-content:center}
.ibtn:hover{background:var(--neutral)}
.ibtn.rec{background:var(--danger-bg);color:var(--danger-text);animation:pulse-red 1.2s infinite}
.ibtn:disabled{color:var(--text-disabled);cursor:default}
.imsg{display:flex;align-items:flex-start;gap:6px;font-size:12px;line-height:16px;margin-top:6px;min-height:16px}
.imsg:empty{display:none}
.imsg .ic{margin-top:0}
.imsg.error{color:var(--danger-text)}
.imsg.success{color:var(--success-text)}
.imsg.info{color:var(--text-subtle)}
.imsg.ai{color:var(--disc-text)}
.hint{font-size:12px;line-height:16px;color:var(--text-subtlest);margin-top:6px}
.hint:empty{display:none}
.hint code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:var(--neutral);color:var(--text);padding:2px 6px;border-radius:3px;
  font-size:13px;letter-spacing:1px;display:inline-block;margin:2px 0}
.hint b{color:var(--text)}
.hint .forgot-tip{margin-top:4px}
.hint .forgot-tip:first-child{margin-top:0}
.smsg{display:flex;gap:12px;padding:16px;border-radius:3px;background:var(--info-bg);margin-bottom:16px;text-align:left}
.smsg .ic{color:var(--info-icon)}
.smsg.success{background:var(--success-bg)}.smsg.success .ic{color:var(--success-icon)}
.smsg.discovery{background:var(--disc-bg)}.smsg.discovery .ic{color:var(--disc-icon)}
.smsg-title{font-weight:600;color:var(--text)}
.smsg-desc{color:var(--text);margin-top:2px}
.meaning{font-size:16px;line-height:24px;color:var(--text);margin-top:8px}
.example{font-size:12px;line-height:16px;color:var(--text-subtle);font-style:italic;margin-top:8px}
.example .vi{display:block;color:var(--text-subtlest)}
.stats{display:flex;justify-content:center;gap:16px;font-size:12px;line-height:16px;color:var(--text-subtlest);margin-top:12px}
.stats b{color:var(--text);font-weight:600}
.choices{display:grid;gap:8px}
.opt{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:10px 12px;border:1px solid var(--border);border-radius:3px;
  background:var(--surface);color:var(--text);font-size:14px;line-height:20px;cursor:pointer;transition:background .1s,border-color .1s}
.opt:hover{background:var(--surface-hovered);border-color:var(--border-input)}
.opt .key{width:24px;height:24px;flex:none;border-radius:3px;background:var(--neutral);color:var(--text-subtle);font-size:12px;font-weight:600;
  display:inline-flex;align-items:center;justify-content:center}
.opt.wrong{border-color:var(--danger-bold);background:var(--danger-bg);color:var(--danger-text);cursor:not-allowed}
.opt.right{border-color:var(--success-bold);background:var(--success-bg);color:var(--success-text)}
.kbd-tip{font-size:12px;color:var(--text-subtlest)}
.speak{display:flex;flex-direction:column;align-items:center;gap:8px;padding:4px 0 4px}
.mic-big{width:64px;height:64px;border-radius:50%;border:0;cursor:pointer;background:var(--brand);color:var(--text-inverse);
  display:inline-flex;align-items:center;justify-content:center;transition:transform .15s,background .15s}
.mic-big:hover{background:var(--brand-hovered);transform:scale(1.04)}
.mic-big.rec{background:var(--danger-bold);animation:pulse-red 1.2s infinite}
.mic-big.busy{background:var(--neutral-hovered);color:var(--text-subtle);cursor:progress}
.mic-label{font-size:12px;line-height:16px;color:var(--text-subtle);text-align:center}
.spin{width:14px;height:14px;flex:none;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:spin .7s linear infinite}
.shake{animation:shake .38s}
/* hộp lưu từ (inline dialog) */
.pop{position:fixed;top:16px;right:16px;width:min(360px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;pointer-events:auto;
  background:var(--surface-overlay);color:var(--text);border-radius:8px;box-shadow:var(--shadow-overlay);font-size:14px;line-height:20px;
  animation:drop .18s cubic-bezier(.15,1,.3,1)}
.phead{display:flex;align-items:center;gap:8px;padding:16px 16px 4px}
.ptitle{font-size:16px;line-height:20px;font-weight:600;margin:0}
.phead .ibtn{margin-left:auto}
.pbody{display:flex;flex-direction:column;gap:12px;padding:8px 16px 0}
.pbody .pron{justify-content:flex-start;margin-top:-4px}
.pfoot{display:flex;align-items:center;gap:8px;padding:16px}
.pfoot .grow{margin-right:auto}
.aipanel{border-radius:3px;background:var(--disc-bg);padding:8px 12px;font-size:12px;line-height:16px;color:var(--text);display:flex;gap:8px}
.aipanel .ic{color:var(--disc-icon);margin-top:1px}
.aipanel .row{margin-top:2px}
.aipanel .lbl{color:var(--disc-text);font-weight:600}
/* dịch nhanh khi bôi đen + bong bóng dịch */
.qbtn{position:fixed;width:30px;height:30px;flex:none;border:0;border-radius:50%;padding:0;cursor:pointer;pointer-events:auto;
  display:inline-flex;align-items:center;justify-content:center;background:var(--brand);color:var(--text-inverse);
  box-shadow:var(--shadow-overlay);animation:rise .12s cubic-bezier(.15,1,.3,1)}
.qbtn:hover{background:var(--brand-hovered)}
.qbtn:focus-visible{outline:2px solid var(--border-focused);outline-offset:2px}
.tpop{position:fixed;width:min(360px,calc(100vw - 16px));max-height:70vh;overflow:auto;pointer-events:auto;
  background:var(--surface-overlay);color:var(--text);border-radius:8px;box-shadow:var(--shadow-overlay);font-size:14px;line-height:20px;
  animation:drop .18s cubic-bezier(.15,1,.3,1)}
.tpop .ptitle{word-break:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tpop .pfoot{flex-wrap:wrap;row-gap:8px}
/* đầu + chân cố định, chỉ thân cuộn: nội dung dài không bị che, luôn thấy nút Lưu/Chi tiết */
.tpop{display:flex;flex-direction:column;overflow:hidden}
.tpop .phead,.tpop .pfoot{flex:none}
.tpop .pbody{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-bottom:4px;
  scrollbar-width:thin;scrollbar-color:var(--text-subtlest) transparent}
.tpop .pbody::-webkit-scrollbar{width:8px}
.tpop .pbody::-webkit-scrollbar-thumb{background:var(--text-subtlest);border-radius:4px}
.tpop.quick{width:min(300px,calc(100vw - 16px))}
.tmeta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;line-height:16px;color:var(--text-subtle);margin-top:2px}
.tbig{font-size:20px;line-height:28px;font-weight:600;color:var(--text);word-break:break-word;margin-top:4px}
.tbig.long{font-size:15px;line-height:22px;font-weight:500}
.detail{display:flex;flex-direction:column;gap:4px;margin-top:10px;font-size:13px;line-height:20px;color:var(--text-subtle)}
.detail .dl b{color:var(--text);font-weight:600}
.twords{display:flex;flex-direction:column;gap:6px;margin-top:10px;padding-top:10px;border-top:1px solid var(--border)}
.tword{display:flex;align-items:center;gap:6px;font-size:13px;line-height:18px;color:var(--text)}
.tword .en{font-weight:600}
.tword .vi{color:var(--text-subtle)}
.tword .btn{margin-left:auto;height:24px;padding:0 8px;font-size:12px}
.xpanel{border-radius:6px;background:var(--disc-bg);padding:12px;font-size:13px;line-height:20px;color:var(--text);margin-top:12px}
.xpanel .xhead{display:flex;align-items:center;gap:6px;font-size:12px;line-height:16px;font-weight:700;color:var(--disc-text);
  text-transform:uppercase;letter-spacing:.03em}
.xpanel .xhead .ic{color:var(--disc-icon)}
.xpanel .xsect{margin-top:8px}
.xpanel .xlbl{font-weight:600;color:var(--disc-text);font-size:12px;line-height:16px}
.xpanel ul{margin:2px 0 0;padding-left:18px}
.xpanel li{margin:2px 0}
.xpanel .xex{font-style:italic;color:var(--text-subtle);margin-top:4px}
.xpanel .xex .vi{display:block;font-style:normal;color:var(--text-subtlest);font-size:12px}
/* dịch vùng màn hình bằng AI (OCR) */
.ocrsel{position:fixed;inset:0;pointer-events:auto;cursor:crosshair;background:rgba(0,0,0,.25);
  touch-action:none;user-select:none;-webkit-user-select:none}
.ocrhint{position:fixed;top:14px;left:50%;transform:translateX(-50%);pointer-events:none;max-width:calc(100vw - 32px);
  padding:6px 12px;border-radius:3px;background:var(--surface-overlay);color:var(--text);box-shadow:var(--shadow-overlay);
  font-size:13px;line-height:20px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ocrrect{position:fixed;pointer-events:none;border:2px solid var(--brand);border-radius:2px;
  box-shadow:0 0 0 1px #FFFFFF80,0 2px 8px #091E4233}
.ocrsize{position:fixed;pointer-events:none;padding:2px 6px;border-radius:3px;background:var(--brand);color:var(--text-inverse);
  font-size:11px;line-height:16px;font-weight:600;white-space:nowrap;box-shadow:var(--shadow-overlay)}
.ocrframe{position:fixed;pointer-events:none;border:2px solid var(--brand);border-radius:2px;box-shadow:0 0 0 1px #FFFFFF60}
.ocrlayer{position:fixed;pointer-events:none;display:block;border-radius:2px}
.ocrtop{position:fixed;pointer-events:auto;display:flex;align-items:center;gap:4px;max-width:calc(100vw - 16px);
  padding:6px;background:var(--surface-overlay);color:var(--text);border-radius:8px;box-shadow:var(--shadow-overlay);
  font-size:14px;line-height:20px;overflow-x:auto;animation:drop .18s cubic-bezier(.15,1,.3,1)}
.ocrtop .btn{height:28px;padding:0 8px;font-size:12px}
.ocrtop .ibtn{width:28px;height:28px}
.seg{display:inline-flex;flex:none;background:var(--neutral);border-radius:3px;padding:2px}
.seg button{flex:none;border:0;border-radius:2px;background:transparent;color:var(--text-subtle);cursor:pointer;
  font-size:12px;line-height:16px;font-weight:600;padding:4px 8px;white-space:nowrap}
.seg button:hover{color:var(--text)}
.seg button.on{background:var(--surface-overlay);color:var(--text);box-shadow:0 1px 1px #091E4233}
.ocrbox{width:min(300px,calc(100vw - 16px))}
.ocrlist{position:fixed;pointer-events:auto;width:min(380px,calc(100vw - 16px));max-height:50vh;overflow:auto;
  background:var(--surface-overlay);color:var(--text);border-radius:8px;box-shadow:var(--shadow-overlay);
  font-size:13px;line-height:18px;animation:drop .18s cubic-bezier(.15,1,.3,1)}
.ocrpairs{padding:6px 0}
.ocrpair{padding:6px 12px}
.ocrpair + .ocrpair{border-top:1px solid var(--border)}
.ocrpair .en{color:var(--text-subtle)}
.ocrpair .vi{color:var(--text);font-weight:500;margin-top:2px}
.ocrnone{padding:12px;color:var(--text-subtlest)}
.ocrlist .twords{margin:0;padding:10px 12px;border-top:1px solid var(--border)}
.ocrlist .pfoot{padding:8px 12px 12px;border-top:1px solid var(--border)}
@keyframes fade{from{opacity:0}to{opacity:1}}
@keyframes rise{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}
@keyframes drop{from{transform:translateY(-8px);opacity:0}to{transform:none;opacity:1}}
@keyframes shake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(12,102,228,.45)}100%{box-shadow:0 0 0 10px rgba(12,102,228,0)}}
@keyframes pulse-red{0%{box-shadow:0 0 0 0 rgba(201,55,44,.45)}100%{box-shadow:0 0 0 12px rgba(201,55,44,0)}}`;

  let alive = true;
  let host = null, root = null;
  let lock = null;      // trạng thái màn hình khóa
  let saveBox = null;
  let quickEl = null, quickData = null, quickTimer = null; // nút dịch nhanh cạnh chữ bôi đen
  let tr = null;        // bong bóng dịch nhanh
  let ocr = null;       // thẻ dịch vùng màn hình (OCR)
  let selLayer = null;  // lớp chọn vùng để chụp
  let ctrlDown = false, ctrlClean = false, ctrlTapAt = 0; // theo dõi "nhấn Ctrl 2 lần" để dịch
  let settings = VL.normSettings();
  let caps = { llm: false, llmName: 'AI', deepgram: false, mic: false };
  const aiName = () => caps.llmName || 'AI';
  let tickTimer = null, rootObserver = null, syncTimer = null;
  let savedOverflow = null;

  /* ---------- tiện ích DOM ---------- */

  function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'value') el.value = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) {
      if (c == null || c === false) continue;
      el.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return el;
  }
  const I = (name, size = 16) => VL.icon(name, size);
  const spinner = () => h('span', { class: 'spin', 'aria-hidden': 'true' });

  function btn(label, { kind = '', icon, onclick, type = 'button', title } = {}) {
    return h('button', { class: `btn ${kind}`, type, title, onclick }, icon ? I(icon) : null, label ? h('span', {}, label) : null);
  }
  const lozenge = (text, kind = '') => h('span', { class: `lz ${kind}` }, text);

  const MT_NAMES = { google: 'Google Dịch', microsoft: 'Microsoft Translator' };
  const MSG_ICONS = { error: 'error', success: 'success', info: 'info', ai: 'sparkles' };
  function setMsg(el, kind, text, { loading = false } = {}) {
    el.className = `imsg ${kind || ''}`;
    el.textContent = '';
    if (!text) return;
    el.append(loading ? spinner() : I(MSG_ICONS[kind] || 'info', 16), h('span', {}, text));
  }

  function sectionMsg(kind, title, desc, iconName) {
    return h('div', { class: `smsg ${kind}` },
      I(iconName || (kind === 'discovery' ? 'sparkles' : kind === 'success' ? 'success' : 'info'), 20),
      h('div', {}, h('div', { class: 'smsg-title' }, title), desc ? h('div', { class: 'smsg-desc' }, desc) : null));
  }

  async function send(m) {
    try {
      return await chrome.runtime.sendMessage(m);
    } catch (e) {
      if (/context invalidated/i.test(String(e))) teardown();
      return null;
    }
  }

  /**
   * Gọi AI qua cổng stream 'vl-ai-stream' → Promise<result>.
   * - onPart(m) được gọi với từng phần đã xong (m.kind === 'part').
   * - Cổng đứt trước khi có 'done' → fallback sendMessage(req) đúng một lần.
   * - Trả về Promise có thêm .cancel() để ngắt cổng khi đóng bong bóng / dịch mới.
   */
  function streamAi(req, onPart) {
    let port = null, finished = false, done = false, resolveFn = null;
    const p = new Promise((resolve) => {
      resolveFn = resolve;
      const fallback = async () => {
        if (finished) return;
        finished = true;
        resolve(await send(req));
      };
      try {
        port = chrome.runtime.connect({ name: 'vl-ai-stream' });
      } catch (e) {
        return fallback();
      }
      port.onMessage.addListener((m) => {
        if (finished || !m) return;
        if (m.kind === 'part') {
          if (typeof onPart === 'function') {
            try { onPart(m); } catch (e) { /* lỗi vẽ không chặn stream */ }
          }
          return;
        }
        if (m.kind === 'done') {
          finished = true;
          done = true;
          resolve(m.result);
          try { port.disconnect(); } catch (e) { /* cổng đã đóng */ }
        }
      });
      port.onDisconnect.addListener(fallback);
      try {
        port.postMessage(req);
      } catch (e) {
        fallback();
      }
    });
    p.cancel = () => {
      if (done) return;
      finished = true;
      try { port && port.disconnect(); } catch (e) { /* bỏ qua */ }
      if (resolveFn) resolveFn(null); // để await thoát, caller tự kiểm tra tr !== state
    };
    return p;
  }

  const speak = VL.makeSpeaker(send);

  /** Dòng phát âm: [loa] /phiên âm/ · đọc: … */
  function pronRow(getText, { readingText } = {}) {
    const ipa = h('span', { class: 'ipa', 'data-empty': '' });
    const reading = h('span', { class: 'reading' });
    const b = h('button', {
      class: 'spk', type: 'button', title: 'Nghe phát âm (nhấn lần nữa để nghe chậm)', 'aria-label': 'Nghe phát âm',
      onclick: () => speak(getText(), b)
    }, I('speaker', 15));
    const row = h('div', { class: 'pron' }, b, ipa, reading);
    let seq = 0;
    let state = { ipa: '', reading: readingText || '', fallbackIpa: '' };
    const paint = () => {
      const shown = state.ipa || state.fallbackIpa;
      if (shown || !ipa.getAttribute('data-empty')) ipa.textContent = shown;
      reading.textContent = state.reading ? `${shown ? '· ' : ''}đọc: ${state.reading}` : '';
    };
    /** Gán phiên âm/cách đọc do AI gợi ý (dùng khi từ điển không có) */
    const setAi = ({ ipa: aiIpa, reading: r }) => {
      state.fallbackIpa = aiIpa || '';
      state.reading = r || state.reading || (!state.ipa && aiIpa ? VL.ipaToVi(aiIpa) : '');
      paint();
    };
    const refresh = async () => {
      const text = VL.clean(getText(), 120);
      const my = ++seq;
      state = { ipa: '', reading: readingText || '', fallbackIpa: '' };
      ipa.textContent = '';
      ipa.setAttribute('data-empty', text ? 'đang tra phiên âm…' : '');
      b.disabled = !text;
      if (!text) return paint();
      const r = await send({ type: 'getPron', en: text });
      if (my !== seq) return;
      ipa.setAttribute('data-empty', '');
      state.ipa = (r && r.ipa) || '';
      state.reading = (r && r.reading) || state.reading || (r && r.readingAuto) || '';
      paint();
    };
    refresh();
    return { row, refresh, setAi, play: () => speak(getText(), b) };
  }

  /** Thu âm qua Deepgram: start -> (tự dừng sau maxMs hoặc bấm lại) -> kết quả */
  function makeRecorder({ lang, maxMs, onState, onResult }) {
    let state = 'idle', timer = null;
    const set = (s) => { state = s; onState(s); };
    async function start() {
      if (state !== 'idle') return;
      set('starting');
      const r = await send({ type: 'recStart', maxMs: maxMs + 1500 });
      if (state !== 'starting') return;
      if (!r || !r.ok) { set('idle'); onResult({ ok: false, error: (r && r.error) || 'unknown' }); return; }
      set('recording');
      timer = setTimeout(stop, maxMs);
    }
    async function stop() {
      if (state !== 'recording') return;
      clearTimeout(timer);
      set('processing');
      const r = await send({ type: 'recStop', lang });
      if (state !== 'processing') return;
      set('idle');
      onResult(r || { ok: false, error: 'unknown' });
    }
    return {
      toggle: () => (state === 'idle' ? start() : state === 'recording' ? stop() : null),
      cancel() {
        clearTimeout(timer);
        if (state === 'recording' || state === 'starting') send({ type: 'recCancel' });
        state = 'cancelled';
      }
    };
  }

  function recError(code) {
    return {
      'no-key': 'Chưa cấu hình Deepgram trong Cài đặt.',
      'mic-denied': 'Chưa cấp quyền micro — vào Cài đặt › AI & giọng nói để cấp quyền.',
      'mic-error': 'Không mở được micro.',
      empty: 'Không thu được âm thanh, thử lại nhé.',
      auth: 'Key Deepgram không hợp lệ.',
      network: 'Không kết nối được Deepgram.'
    }[code] || 'Nhận diện giọng nói bị lỗi, thử lại nhé.';
  }

  /** Nút micro nhỏ trong ô nhập: nói -> điền chữ vào ô -> tự gửi */
  function micButton(lang, input, onDone) {
    const b = h('button', { class: 'ibtn', type: 'button', title: lang === 'vi' ? 'Nói nghĩa tiếng Việt' : 'Nói từ tiếng Anh', 'aria-label': 'Trả lời bằng giọng nói' }, I('mic', 16));
    const rc = makeRecorder({
      lang, maxMs: 5000,
      onState: (s) => {
        b.className = 'ibtn' + (s === 'recording' ? ' rec' : '');
        b.disabled = s === 'processing' || s === 'starting';
        b.textContent = '';
        b.append(s === 'processing' || s === 'starting' ? spinner() : I(s === 'recording' ? 'stop' : 'mic', 16));
        if (lock && lock.el.msg && s === 'recording') setMsg(lock.el.msg, 'info', 'Đang nghe… nói xong bấm nút đỏ (tự dừng sau 5 giây).');
        if (lock && lock.el.msg && s === 'processing') setMsg(lock.el.msg, 'info', 'Đang nhận diện giọng nói…', { loading: true });
      },
      onResult: (r) => {
        if (!r.ok) return lock && setMsg(lock.el.msg, 'error', recError(r.error));
        const text = (r.transcript || '').trim();
        if (!text) return lock && setMsg(lock.el.msg, 'error', 'Không nghe rõ, thử lại nhé.');
        input.value = text.replace(/[.!?]+$/, '');
        if (lock) setMsg(lock.el.msg, '', '');
        onDone();
      }
    });
    b.addEventListener('click', rc.toggle);
    return { el: b, rc };
  }

  /** atRoot: gắn thẳng vào trang (màn hình khóa). Còn lại, trang đang toàn màn hình thì phải nằm trong phần tử đó mới thấy được */
  function ensureHost(atRoot = !!lock) {
    if (!host) {
      host = document.createElement('vocab-lock-ui');
      const st = host.style; // dùng CSSOM để không bị CSP của trang chặn
      for (const [p, v] of [['all', 'initial'], ['position', 'fixed'], ['inset', '0'], ['z-index', '2147483647'],
        ['pointer-events', 'none'], ['display', 'block']]) st.setProperty(p, v, 'important');
      root = host.attachShadow({ mode: 'open' });
      try {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(CSS);
        root.adoptedStyleSheets = [sheet];
      } catch (e) {
        const s = document.createElement('style');
        s.textContent = CSS;
        root.appendChild(s);
      }
      root.addEventListener('keydown', onRootKey);
      for (const t of STOP_INSIDE) root.addEventListener(t, (e) => e.stopPropagation());
    }
    const fs = atRoot ? null : document.fullscreenElement;
    const home = fs && !/^(VIDEO|IFRAME|IMG|CANVAS)$/.test(fs.tagName) ? fs : document.documentElement;
    if (home && host.parentNode !== home) home.appendChild(host);
  }

  function onRootKey(e) {
    if (lock && lock.phase === 'ask' && lock.mode === 'choice' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const i = 'abcd'.indexOf(e.key.toLowerCase()) >= 0 ? 'abcd'.indexOf(e.key.toLowerCase()) : '1234'.indexOf(e.key);
      if (i >= 0 && lock.el.opts && lock.el.opts[i]) { e.preventDefault(); lock.el.opts[i].click(); }
    }
    if (saveBox && e.key === 'Escape') closeSaveBox();
  }

  /* ---------- màn hình khóa ---------- */

  function guard(e) {
    if (!lock) return;
    const path = e.composedPath ? e.composedPath() : [];
    if (host && path.includes(host)) return; // sự kiện trong UI của mình -> cho qua
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
    if (e.type === 'focusin') setTimeout(focusLock, 0);
  }

  function focusLock() {
    if (!lock) return;
    const t = lock.phase === 'done' ? lock.el.primary
      : lock.el.input || (lock.el.opts && lock.el.opts.find((o) => !o.disabled)) || lock.el.micBig;
    if (t && root.activeElement !== t) t.focus({ preventScroll: true });
  }

  /* Video / nhạc: tạm dừng khi khóa, trả lời xong thì tự phát tiếp đúng những cái đang phát lúc trước */
  const pausedByUs = new Set();

  function pauseMedia(initial) {
    // Thoát toàn màn hình để màn hình hỏi không bị video che mất
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (settings.pauseMedia === false) return;
    for (const m of document.querySelectorAll('video, audio')) {
      try {
        if (m.paused) continue;
        // Chỉ nhớ media đang phát lúc bắt đầu khóa; video tự phát (autoplay) trong lúc khóa thì chỉ dừng, không phát lại
        if (initial) pausedByUs.add(m);
        m.pause();
      } catch (e) { /* bỏ qua */ }
    }
  }

  function resumeMedia() {
    const list = [...pausedByUs];
    pausedByUs.clear();
    if (!list.length) return;
    setTimeout(() => {
      for (const m of list) {
        // Bỏ qua nếu phần tử đã bị gỡ khỏi trang, đã phát lại hoặc đã hết
        if (!m.isConnected || !m.paused || m.ended) continue;
        try {
          const p = m.play();
          if (p && p.catch) p.catch(() => {});
        } catch (e) { /* bỏ qua */ }
      }
    }, 250);
  }

  function engage() {
    const de = document.documentElement;
    if (de && savedOverflow === null) {
      savedOverflow = [de.style.getPropertyValue('overflow'), de.style.getPropertyPriority('overflow')];
      de.style.setProperty('overflow', 'hidden', 'important');
    }
    pauseMedia(true);
    try {
      const a = document.activeElement;
      if (a && a !== host && a !== document.body && a.blur) a.blur();
    } catch (e) {}
    clearInterval(tickTimer);
    tickTimer = setInterval(() => { pauseMedia(); ensureHost(); }, 700);
  }

  function disengage(resume = true) {
    clearInterval(tickTimer);
    tickTimer = null;
    const de = document.documentElement;
    if (de && savedOverflow !== null) {
      if (savedOverflow[0]) de.style.setProperty('overflow', savedOverflow[0], savedOverflow[1]);
      else de.style.removeProperty('overflow');
    }
    savedOverflow = null;
    if (resume) resumeMedia();
  }

  /** Dòng phụ dưới từ: loại từ + ghi chú. Lúc đang hỏi thì ẩn ghi chú (thường chứa câu ví dụ kèm nghĩa → lộ đáp án) */
  function metaLine(w, { withNote = true } = {}) {
    const note = withNote ? w.note : '';
    if (!w.pos && !note) return null;
    return h('div', { class: 'meta' }, w.pos ? lozenge(w.pos) : null, note ? h('span', { class: 'note-text' }, note) : null);
  }

  function splitCloze(sentence, answer) {
    const i = sentence.toLowerCase().indexOf(answer.toLowerCase());
    if (i < 0) return [sentence, ''];
    return [sentence.slice(0, i), sentence.slice(i + answer.length)];
  }

  function showLock(pq, w) {
    let mode = pq.mode || 'meaning';
    if ((mode === 'cloze' && !(pq.cloze && pq.cloze.sentence)) || (mode === 'choice' && !Array.isArray(pq.choices))) mode = 'meaning';
    const sig = `${pq.wordId}|${mode}|${pq.startedAt}`;
    if (lock && lock.sig === sig) {
      lock.attempts = Math.max(lock.attempts, pq.attempts || 0);
      if (lock.phase === 'ask') { renderHint(); updateLeft(); }
      return;
    }
    hideLock(false); // đổi sang câu hỏi khác: giữ trạng thái tạm dừng, chưa phát lại
    hideQuick();
    closeTranslate();
    closeOcr();
    ensureHost(true);

    lock = { sig, wordId: w.id, word: w, pq, mode, phase: 'ask', attempts: pq.attempts || 0, el: {} };
    const head = h('header', { class: 'mhead' },
      h('h1', { class: 'mtitle' }, 'Ôn từ vựng'),
      lozenge(VL.MODE_LABELS[mode] || mode, 'info'),
      mode === 'cloze' && pq.cloze && pq.cloze.ai ? lozenge('AI', 'discovery') : null,
      h('span', { class: 'lockinfo', title: 'Trả lời đúng để mở khóa trình duyệt' }, I('lock', 12), 'Đang khóa'));
    const body = h('div', { class: 'mbody' });
    const foot = h('footer', { class: 'mfoot' });
    const modal = h('form', {
      class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Vocab Lock – ôn từ vựng', novalidate: true,
      onsubmit: (e) => { e.preventDefault(); submitAnswer(); }
    }, head, body, foot);
    modal.addEventListener('mouseenter', () => { if (lock) lock.hover = true; });
    modal.addEventListener('mouseleave', () => { if (lock) lock.hover = false; });
    const overlay = h('div', { class: 'blanket' }, modal);
    root.appendChild(overlay);
    Object.assign(lock.el, { overlay, modal, body, foot });

    buildAsk();
    engage();
    setTimeout(focusLock, 40);
    // Chỉ tab đang xem mới tự đọc (không đọc ở kiểu câu hỏi mà âm thanh làm lộ đáp án)
    if (settings.autoSpeak && document.visibilityState === 'visible' && lock.el.pron) setTimeout(() => lock && lock.el.pron && lock.el.pron.play(), 300);
  }

  function buildAsk() {
    const { body, foot } = lock.el;
    const w = lock.word, mode = lock.mode;
    body.textContent = '';
    foot.textContent = '';
    const msg = h('div', { class: 'imsg', 'aria-live': 'polite' });
    const hint = h('div', { class: 'hint' });
    const left = h('span', { class: 'left' });
    Object.assign(lock.el, { msg, hint, left, input: null, opts: null, micBig: null, pron: null, trans: null });

    if (mode === 'meaning' || mode === 'reverse' || mode === 'cloze') {
      let card, label, placeholder, lang;
      if (mode === 'meaning') {
        const pron = pronRow(() => w.en);
        lock.el.pron = pron;
        card = h('div', { class: 'wordcard' },
          h('div', { class: 'prompt' }, 'Nghĩa tiếng Việt của từ này là gì?'),
          h('div', { class: 'word' }, w.en), pron.row, metaLine(w, { withNote: false }));
        label = 'Nghĩa tiếng Việt'; placeholder = 'Gõ nghĩa tiếng Việt…'; lang = 'vi';
      } else if (mode === 'reverse') {
        card = h('div', { class: 'wordcard' },
          h('div', { class: 'prompt' }, 'Từ tiếng Anh nào có nghĩa là'),
          h('div', { class: 'word vi' }, w.vi),
          w.pos ? h('div', { class: 'meta' }, lozenge(w.pos)) : null);
        label = 'Từ tiếng Anh'; placeholder = 'Gõ từ tiếng Anh…'; lang = 'en';
      } else {
        const c = lock.pq.cloze;
        const [a, b] = splitCloze(c.sentence, c.answer);
        const trans = h('div', { class: 'trans' });
        lock.el.trans = trans;
        card = h('div', { class: 'wordcard' },
          h('div', { class: 'prompt' }, 'Điền từ còn thiếu vào chỗ trống'),
          h('div', { class: 'sentence' }, a, h('span', { class: 'blank', 'aria-label': 'chỗ trống' }), b),
          h('div', { class: 'meta' }, 'Nghĩa của từ cần điền:', h('b', {}, VL.meanings(w.vi).join(', ') || w.vi)),
          trans);
        label = 'Từ còn thiếu'; placeholder = 'Gõ từ tiếng Anh…'; lang = 'en';
      }
      const input = h('input', { type: 'text', placeholder, autocomplete: 'off', spellcheck: 'false', 'aria-label': label });
      input.addEventListener('input', () => lock && lock.el.tf.classList.remove('invalid'));
      const tf = h('div', { class: 'tf' }, input);
      if (settings.voiceAnswer && caps.deepgram) {
        const mic = micButton(lang, input, () => submitAnswer());
        tf.append(mic.el);
        lock.el.rc = mic.rc;
      }
      body.append(card, h('div', { class: 'field' }, h('label', { class: 'flabel' }, label), tf, msg, hint));
      lock.el.input = input;
      lock.el.tf = tf;
      lock.el.submit = btn('Trả lời', { kind: 'primary', type: 'submit' });
      foot.append(left, lock.el.submit);
    } else if (mode === 'choice') {
      const pron = pronRow(() => w.en);
      lock.el.pron = pron;
      const card = h('div', { class: 'wordcard' },
        h('div', { class: 'prompt' }, 'Chọn nghĩa đúng của từ'),
        h('div', { class: 'word' }, w.en), pron.row, w.pos ? h('div', { class: 'meta' }, lozenge(w.pos)) : null);
      const list = h('div', { class: 'choices', role: 'group', 'aria-label': 'Các đáp án' });
      lock.pq.choices.forEach((c, i) => {
        const b = h('button', { type: 'button', class: 'opt' }, h('span', { class: 'key' }, 'ABCD'[i]), h('span', {}, c.text));
        b.addEventListener('click', () => pickChoice(b, c));
        list.append(b);
      });
      lock.el.opts = [...list.children];
      body.append(card, list, msg);
      foot.append(left, h('span', { class: 'kbd-tip' }, 'Phím tắt: A · B · C · D'));
    } else if (mode === 'speak') {
      const pron = pronRow(() => w.en);
      lock.el.pron = pron;
      const card = h('div', { class: 'wordcard' },
        h('div', { class: 'prompt' }, 'Đọc to từ này'),
        h('div', { class: 'word' }, w.en), pron.row,
        h('div', { class: 'meta' }, VL.meanings(w.vi).join(', ')));
      const micBig = h('button', { type: 'button', class: 'mic-big', 'aria-label': 'Bấm để nói' }, I('mic', 26));
      const micLabel = h('div', { class: 'mic-label' }, 'Bấm micro rồi đọc to từ ở trên');
      const rc = makeRecorder({
        lang: 'en', maxMs: 3500,
        onState: (s) => {
          micBig.className = 'mic-big' + (s === 'recording' ? ' rec' : s === 'processing' || s === 'starting' ? ' busy' : '');
          micBig.textContent = '';
          micBig.append(s === 'processing' || s === 'starting' ? spinner() : I(s === 'recording' ? 'stop' : 'mic', 26));
          micLabel.textContent = {
            starting: 'Đang mở micro…', recording: 'Đang nghe… bấm lại để dừng (tự dừng sau 3 giây)',
            processing: 'Đang nhận diện…', idle: 'Bấm micro rồi đọc to từ ở trên'
          }[s] || '';
        },
        onResult: handleSpeakResult
      });
      micBig.addEventListener('click', rc.toggle);
      Object.assign(lock.el, { micBig, rc });
      body.append(card, h('div', { class: 'speak' }, micBig, micLabel), msg, hint);
      foot.append(left, btn('Gõ nghĩa thay vì nói', { kind: 'subtle', onclick: switchToMeaning }));
    }
    renderHint();
    updateLeft();
  }

  function updateLeft() {
    if (lock && lock.el.left) lock.el.left.textContent = lock.attempts ? `Đã sai ${lock.attempts} lần` : '';
  }

  function renderHint() {
    if (!lock || !lock.el.hint) return;
    const n = lock.attempts, el = lock.el.hint, w = lock.word, mode = lock.mode;
    el.textContent = '';
    if (mode === 'choice') return;
    if (mode === 'speak') {
      if (n >= 2) el.append('Mẹo: bấm nút loa để nghe mẫu, nhấn 2 lần để nghe chậm.');
      return;
    }
    // Chế độ nghĩa: gợi ý TẤT CẢ các nghĩa đã lưu (gõ đúng 1 trong số đó là được), không chỉ nghĩa đầu
    const targets = mode === 'meaning' ? (VL.meanings(w.vi).length ? VL.meanings(w.vi) : [w.vi])
      : [mode === 'reverse' ? w.en : lock.pq.cloze.answer];
    const many = targets.length > 1;
    if (mode === 'cloze' && n >= 1 && lock.el.trans && lock.pq.cloze.vi) lock.el.trans.textContent = `“${lock.pq.cloze.vi}”`;
    if (n >= 3) {
      el.append(many ? 'Các đáp án: ' : 'Đáp án là ');
      targets.forEach((t, i) => el.append(i ? ', ' : '', h('b', {}, t)));
      el.append(many ? ' — gõ lại 1 trong số đó để mở khóa nhé.' : ' — gõ lại để mở khóa nhé.');
    } else if (n >= 1) {
      el.append(many ? `Gợi ý (gõ 1 trong ${targets.length} nghĩa): ` : 'Gợi ý: ');
      targets.forEach((t) => el.append(h('code', {}, VL.mask(t)), ' '));
    }
    if (n < 3) el.append(h('div', { class: 'forgot-tip' }, 'Quên rồi? Gõ ', h('code', {}, '.'), ' rồi Enter để xem đáp án.'));
  }

  function shake() {
    const m = lock.el.modal;
    m.classList.remove('shake');
    void m.offsetWidth;
    m.classList.add('shake');
  }

  function setBusy(b) {
    lock.busy = b;
    if (lock.el.submit) lock.el.submit.disabled = b;
    if (lock.el.input) lock.el.input.readOnly = b;
  }

  async function submitAnswer() {
    if (!lock || lock.phase !== 'ask' || lock.busy || !lock.el.input) return;
    const val = lock.el.input.value;
    if (!val.trim()) return focusLock();
    if (val.trim() === '.') return revealAnswer();
    const w = lock.word, mode = lock.mode;
    let ok = false;
    if (mode === 'meaning') ok = VL.check(val, w.vi, settings.ignoreAccents);
    else if (mode === 'reverse') ok = VL.checkEn(val, [w.en]);
    else if (mode === 'cloze') ok = VL.checkEn(val, [lock.pq.cloze.answer, w.en]);
    if (ok) return correct();

    // Không khớp chữ -> nhờ AI xem có đúng ý không
    if (mode === 'meaning' && caps.llm && settings.aiGrade) {
      setBusy(true);
      setMsg(lock.el.msg, 'ai', `${aiName()} đang xem câu trả lời của bạn…`, { loading: true });
      const r = await send({ type: 'aiGrade', wordId: w.id, answer: val });
      if (!lock || lock.phase !== 'ask') return;
      setBusy(false);
      if (r && r.ok && r.correct) return correct({ ai: true, reason: r.reason, answer: VL.clean(val, 80) });
      return wrong(r && r.ok ? r.reason : `(Không chấm được bằng AI: ${(r && r.error) || 'lỗi'})`);
    }
    wrong();
  }

  function wrong(extra) {
    lock.attempts++;
    setMsg(lock.el.msg, 'error', `Chưa đúng rồi.${extra ? ' ' + extra : ' Thử lại nhé!'}`);
    if (lock.el.tf) lock.el.tf.classList.add('invalid');
    shake();
    if (lock.el.input) lock.el.input.select();
    renderHint();
    updateLeft();
    send({ type: 'quizWrong', wordId: lock.wordId });
  }

  // Gõ "." = quên từ: tính như sai đủ 3 lần để hiện luôn đáp án (vẫn phải gõ lại mới mở khóa)
  function revealAnswer() {
    lock.attempts = Math.max(lock.attempts + 1, 3);
    setMsg(lock.el.msg, 'info', 'Đáp án ở bên dưới — gõ lại để mở khóa nhé.');
    if (lock.el.tf) lock.el.tf.classList.remove('invalid');
    lock.el.input.value = '';
    renderHint();
    updateLeft();
    focusLock();
    send({ type: 'quizWrong', wordId: lock.wordId, reveal: true });
  }

  function pickChoice(b, c) {
    if (!lock || lock.phase !== 'ask' || b.disabled) return;
    if (c.correct) {
      b.classList.add('right');
      return correct();
    }
    b.classList.add('wrong');
    b.disabled = true;
    lock.attempts++;
    setMsg(lock.el.msg, 'error', 'Chưa đúng, chọn lại nhé.');
    shake();
    updateLeft();
    send({ type: 'quizWrong', wordId: lock.wordId });
    setTimeout(focusLock, 0);
  }

  function handleSpeakResult(r) {
    if (!lock || lock.phase !== 'ask') return;
    if (!r.ok) return setMsg(lock.el.msg, 'error', recError(r.error)); // lỗi kỹ thuật không tính là sai
    const heard = (r.transcript || '').trim();
    const target = VL.normEn(lock.word.en);
    const said = VL.normEn(heard);
    if (said && ` ${said} `.includes(` ${target} `)) {
      const toks = target.split(' ');
      const confs = (r.words || []).filter((x) => toks.includes(VL.normEn(x.word))).map((x) => x.confidence || 0);
      const conf = confs.length ? Math.round((confs.reduce((a, b) => a + b, 0) / confs.length) * 100) : 0;
      return correct({ speak: { heard, conf } });
    }
    lock.attempts++;
    setMsg(lock.el.msg, 'error', heard ? `Nghe được “${heard}” — chưa khớp, đọc lại nhé.` : 'Không nghe rõ, đọc lại to hơn nhé.');
    shake();
    renderHint();
    updateLeft();
    send({ type: 'quizWrong', wordId: lock.wordId });
  }

  function switchToMeaning() {
    if (!lock) return;
    if (lock.el.rc) lock.el.rc.cancel();
    send({ type: 'quizSwitch', wordId: lock.wordId });
  }

  async function correct(extra) {
    if (!lock || lock.busy) return;
    lock.busy = true;
    if (lock.el.rc) lock.el.rc.cancel();
    const res = await send({ type: 'quizCorrect', wordId: lock.wordId });
    if (!lock) return;
    lock.busy = false;
    showSuccess((res && res.word) || lock.word, !!(res && res.autoLearned), extra || {});
  }

  function showSuccess(w, autoLearned, extra) {
    lock.phase = 'done';
    const { body, foot } = lock.el;
    body.textContent = '';
    foot.textContent = '';

    if (extra.ai) body.append(sectionMsg('discovery', `${aiName()} chấp nhận câu trả lời`, extra.reason || null));
    else if (extra.speak) {
      body.append(sectionMsg('success', 'Phát âm chuẩn rồi!',
        `Deepgram nghe được “${extra.speak.heard}”${extra.speak.conf ? ` · độ rõ ${extra.speak.conf}%` : ''}.`));
    } else body.append(sectionMsg('success', 'Chính xác!', autoLearned
      ? `Đúng ${w.streak} lần liên tiếp — đã tự đánh dấu là thuộc 🎉` : null));

    const pron = pronRow(() => w.en);
    const card = h('div', { class: 'wordcard' },
      h('div', { class: 'word small' }, w.en), pron.row, metaLine(w),
      h('div', { class: 'meaning' }, w.vi),
      w.example ? h('div', { class: 'example' }, w.example, w.exampleVi ? h('span', { class: 'vi' }, w.exampleVi) : null) : null,
      h('div', { class: 'stats' },
        h('span', {}, 'Đúng ', h('b', {}, String(w.correct || 0))),
        h('span', {}, 'Sai ', h('b', {}, String(w.wrong || 0))),
        h('span', {}, 'Liên tiếp ', h('b', {}, String(w.streak || 0)))));
    body.append(card);

    if (extra.ai && extra.answer) {
      const msg = h('div', { class: 'imsg' });
      const add = btn(`Thêm “${extra.answer}” vào nghĩa`, { kind: 'discovery', icon: 'plus' });
      add.addEventListener('click', async () => {
        add.disabled = true;
        const r = await send({ type: 'addMeaning', wordId: w.id, meaning: extra.answer });
        if (r && r.ok) { add.remove(); setMsg(msg, 'success', 'Đã thêm vào danh sách nghĩa.'); }
        else { add.disabled = false; setMsg(msg, 'error', 'Không thêm được.'); }
      });
      body.append(h('div', {}, add, msg));
    }

    const cont = btn('Tiếp tục', { kind: 'primary', onclick: () => finish(false) });
    const learned = autoLearned ? null : btn('Đã thuộc, không hỏi lại', { kind: 'subtle', onclick: () => finish(true) });
    const exBtn = caps.llm ? btn('Giải thích thêm', { kind: 'discovery', icon: 'sparkles' }) : null;
    foot.append(h('span', { class: 'left' }), exBtn, learned, cont);
    lock.el.primary = cont;

    // Tự mở khóa sau 10 giây (tạm dừng khi đang rê chuột trên hộp thoại)
    let left = 10;
    const label = cont.querySelector('span');
    label.textContent = `Tiếp tục (${left})`;
    if (exBtn) {
      let panel = null;
      exBtn.addEventListener('click', async () => {
        if (!lock || lock.phase !== 'done') return;
        const me = lock;
        clearInterval(lock.countdown);
        label.textContent = 'Tiếp tục';
        exBtn.disabled = true;
        if (panel) panel.remove();
        panel = explainLoading();
        body.append(panel);
        const r = await send({ type: 'aiExplain', en: w.en, vi: w.vi, context: w.context || w.example });
        if (lock !== me) return;
        fillExplain(panel, r);
        exBtn.disabled = false;
      });
    }
    lock.countdown = setInterval(() => {
      if (!lock || lock.hover) return;
      left--;
      if (left <= 0) finish(false);
      else label.textContent = `Tiếp tục (${left})`;
    }, 1000);
    setTimeout(focusLock, 30);
  }

  async function finish(markLearned) {
    if (!lock || lock.finishing) return;
    lock.finishing = true;
    clearInterval(lock.countdown);
    const id = lock.wordId;
    hideLock();
    await send({ type: 'quizFinish', wordId: id, markLearned });
  }

  function hideLock(resume = true) {
    if (!lock) return;
    clearInterval(lock.countdown);
    if (lock.el.rc) lock.el.rc.cancel();
    lock.el.overlay.remove();
    lock = null;
    disengage(resume);
  }

  /* ---------- hộp lưu từ nhanh ---------- */

  function closeSaveBox() {
    if (saveBox) saveBox.remove();
    saveBox = null;
  }

  /** Lấy câu chứa từ đang bôi đen (gửi cho AI để dịch đúng ngữ cảnh) */
  function selectionContext(text) {
    try {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount || !text) return '';
      let el = sel.getRangeAt(0).commonAncestorContainer;
      if (el.nodeType === 3) el = el.parentElement;
      let ctx = '';
      for (let i = 0; i < 5 && el; i++, el = el.parentElement) {
        ctx = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
        if (ctx.length > text.length + 15) break;
      }
      const i = ctx.toLowerCase().indexOf(text.toLowerCase());
      if (i < 0) return VL.clean(ctx, 300);
      const before = ctx.slice(0, i);
      const s = Math.max(before.lastIndexOf('. '), before.lastIndexOf('! '), before.lastIndexOf('? '));
      const start = s < 0 ? 0 : s + 2;
      const rest = ctx.slice(i + text.length);
      const e = rest.search(/[.!?](\s|$)/);
      const end = e < 0 ? ctx.length : i + text.length + e + 1;
      let out = ctx.slice(start, end).trim();
      if (out.length > 300) out = ctx.slice(Math.max(0, i - 140), i + text.length + 140);
      return VL.clean(out, 300);
    } catch (e) {
      return '';
    }
  }

  function field(label, input, { optional, helper } = {}) {
    return h('div', {},
      h('label', { class: 'flabel' }, label, optional ? h('span', { class: 'optional' }, ' (không bắt buộc)') : null),
      h('div', { class: 'tf' }, input),
      helper ? h('div', { class: 'helper' }, helper) : null);
  }

  async function openSaveBox(text, prefill) {
    if (lock) return;
    hideQuick();
    closeTranslate();
    closeOcr();
    text = VL.clean(text || String(window.getSelection() || ''), 120);
    const pre = prefill && typeof prefill === 'object' ? prefill : null;
    const context = pre && typeof pre.context === 'string' ? VL.clean(pre.context, 400) : selectionContext(text);
    ensureHost();
    closeSaveBox();

    const d = await VL.getAll();
    settings = d.settings;
    caps = d.caps;
    if (lock) return;
    const existing = text ? d.words.find((w) => VL.key(w.en) === VL.key(text)) : null;

    const en = h('input', { type: 'text', placeholder: 'vd: ubiquitous', value: text, autocomplete: 'off', spellcheck: 'false' });
    const vi = h('input', { type: 'text', placeholder: 'vd: phổ biến, có mặt khắp nơi', autocomplete: 'off' });
    const note = h('textarea', { rows: '2', placeholder: 'Ghi chú riêng của bạn (Enter để xuống dòng)' });
    const msg = h('div', { class: 'imsg', 'aria-live': 'polite' });
    const aiPanel = h('div', { class: 'aipanel', hidden: true });
    let extras = {};
    let viFromAi = false;

    if (existing) {
      vi.value = existing.vi;
      note.value = existing.note || '';
      for (const f of VL.EXTRA_FIELDS) if (existing[f]) extras[f] = existing[f];
      setMsg(msg, 'info', existing.learned
        ? 'Từ này bạn đã thuộc — lưu lại sẽ đưa nó về danh sách đang học.'
        : 'Từ này đã có — sửa nghĩa nếu muốn cập nhật.');
    }
    if (pre) {
      if (!existing && pre.vi) { vi.value = VL.clean(pre.vi, 300); viFromAi = true; }
      const pe = pre.extras || {};
      for (const f of VL.EXTRA_FIELDS) if (pe[f]) extras[f] = pe[f];
    }

    const pron = pronRow(() => en.value, { readingText: extras.reading });
    if (pre) {
      pron.setAi({ ipa: extras.ipaAI, reading: extras.reading });
      if (!existing && pre.vi) setMsg(msg, 'ai', `Đã điền nghĩa từ ${MT_NAMES[pre.source] || aiName()} — kiểm tra lại rồi bấm Lưu.`);
    }

    function renderAi() {
      aiPanel.textContent = '';
      const rows = [];
      if (extras.pos || extras.reading) {
        rows.push(h('div', { class: 'row' },
          extras.pos ? h('span', { class: 'lbl' }, `${extras.pos}`) : null,
          extras.pos && extras.reading ? ' · ' : null,
          extras.reading ? `đọc: ${extras.reading}` : null));
      }
      if (extras.example) {
        rows.push(h('div', { class: 'row' }, h('i', {}, extras.example)));
        if (extras.exampleVi) rows.push(h('div', { class: 'row' }, extras.exampleVi));
      }
      aiPanel.hidden = !rows.length;
      if (rows.length) aiPanel.append(I('sparkles', 16), h('div', {}, ...rows));
    }
    renderAi();

    let aiBtn = null;
    async function runAi() {
      if (!en.value.trim()) { setMsg(msg, 'error', 'Nhập từ tiếng Anh trước đã.'); en.focus(); return; }
      aiBtn.disabled = true;
      setMsg(msg, 'ai', `${aiName()} đang tra từ…`, { loading: true });
      const r = await send({ type: 'aiFill', en: en.value, context });
      if (!saveBox) return;
      aiBtn.disabled = false;
      if (!r || !r.ok) return setMsg(msg, 'error', (r && r.error) || `Không gọi được ${aiName()}.`);
      if (!vi.value.trim() || viFromAi) { vi.value = r.vi; viFromAi = true; }
      extras = { ...extras, pos: r.pos, ipaAI: r.ipaAI, reading: r.reading, example: r.example, exampleVi: r.exampleVi };
      renderAi();
      pron.setAi({ ipa: r.ipaAI, reading: r.reading });
      setMsg(msg, 'ai', `Đã điền gợi ý từ ${aiName()} — kiểm tra lại rồi bấm Lưu.`);
      vi.focus();
    }

    vi.addEventListener('input', () => { viFromAi = false; });
    let pronTimer = null;
    en.addEventListener('input', () => {
      extras = {};
      renderAi();
      clearTimeout(pronTimer);
      pronTimer = setTimeout(pron.refresh, 500);
    });

    const save = async (e) => {
      e.preventDefault();
      if (!en.value.trim() || !vi.value.trim()) {
        setMsg(msg, 'error', 'Nhập cả từ tiếng Anh và nghĩa tiếng Việt nhé.');
        (en.value.trim() ? vi : en).focus();
        return;
      }
      const res = await send({ type: 'addWord', en: en.value, vi: vi.value, note: note.value, ...extras, context });
      if (res && res.ok) {
        setMsg(msg, 'success', res.status === 'updated' ? 'Đã cập nhật.' : 'Đã lưu vào danh sách học.');
        setTimeout(closeSaveBox, 900);
      } else {
        setMsg(msg, 'error', (res && res.error) || 'Không lưu được, thử lại nhé.');
      }
    };

    if (caps.llm) aiBtn = btn('Gợi ý bằng AI', { kind: 'discovery', icon: 'sparkles', onclick: runAi });

    const box = h('form', { class: 'pop', role: 'dialog', 'aria-label': 'Lưu từ vào Vocab Lock', onsubmit: save },
      h('div', { class: 'phead' },
        h('h2', { class: 'ptitle' }, existing ? 'Cập nhật từ' : 'Lưu từ mới'),
        h('button', { class: 'ibtn', type: 'button', title: 'Đóng (Esc)', 'aria-label': 'Đóng', onclick: closeSaveBox }, I('close', 16))),
      h('div', { class: 'pbody' },
        field('Từ tiếng Anh', en), pron.row,
        field('Nghĩa tiếng Việt', vi, { helper: 'Nhiều nghĩa thì cách nhau bằng dấu phẩy.' }),
        field('Ghi chú', note, { optional: true }),
        aiPanel, msg),
      h('div', { class: 'pfoot' },
        aiBtn ? h('span', { class: 'grow' }, aiBtn) : h('span', { class: 'grow' }),
        btn('Hủy', { kind: 'subtle', onclick: closeSaveBox }),
        btn('Lưu', { kind: 'primary', type: 'submit' })));
    // Ô ghi chú tự giãn theo nội dung; Ctrl/⌘ + Enter để lưu nhanh
    const grow = () => { note.style.height = 'auto'; note.style.height = Math.min(note.scrollHeight, 160) + 'px'; };
    note.addEventListener('input', grow);
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); box.requestSubmit(); } });
    root.appendChild(box);
    saveBox = box;
    grow();
    setTimeout(() => (text ? vi : en).focus(), 30);

    if (aiBtn && text && !existing && (pre ? pre.aiFill : settings.aiAutoFill)) runAi();
  }

  /* ---------- dịch nhanh & giải thích thêm ---------- */

  /** Node (kể cả text node trong shadow root) có thuộc UI của extension không */
  function inUiNode(n) {
    if (!n || !host) return false;
    if (n === host || host.contains(n)) return true;
    try { return !!n.getRootNode && n.getRootNode() === root; } catch (e) { return false; }
  }
  const eventInUi = (e) => {
    const path = e.composedPath ? e.composedPath() : [];
    return !!((host && path.includes(host)) || inUiNode(e.target));
  };

  /** Đang ở trong ô nhập / trình soạn thảo không? (input, textarea, select, contentEditable) */
  function inEditable(target) {
    const ae = document.activeElement;
    if (ae && (/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) || ae.isContentEditable)) return true;
    let n = target;
    if (n && n.nodeType === 3) n = n.parentElement;
    for (let i = 0; i < 5 && n; i++, n = n.parentElement) {
      if (n.nodeType === 1 && (/^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName) || n.isContentEditable)) return true;
    }
    return false;
  }

  function hideQuick() {
    clearTimeout(quickTimer);
    quickTimer = null;
    if (quickEl) quickEl.remove();
    quickEl = null;
    quickData = null;
  }

  function positionQuick() {
    if (!quickEl || !quickData || !quickData.rect) return;
    const r = quickData.rect, size = 30, m = 6;
    let left = r.right + m;
    let top = r.bottom + m;
    if (left + size > window.innerWidth - 4) left = r.left - size - m;
    left = Math.max(4, Math.min(left, window.innerWidth - size - 4));
    top = Math.max(4, Math.min(top, window.innerHeight - size - 4));
    quickEl.style.left = `${left}px`;
    quickEl.style.top = `${top}px`;
  }

  /** Vùng chọn nằm trên chữ đã dịch của tính năng dịch trang -> trả về câu tiếng Anh gốc */
  function ptSourceText(sel) {
    if (!sel || !sel.rangeCount || sel.isCollapsed) return null;
    const range = sel.getRangeAt(0);
    const el = (n) => (n && n.nodeType === 1 ? n : n && n.parentElement);
    const trEl = el(range.commonAncestorContainer) && el(range.commonAncestorContainer).closest('vl-tr');
    const scope = trEl || (el(range.commonAncestorContainer) && el(range.commonAncestorContainer).closest('vl-s'));
    if (!scope) return null;
    const list = scope.matches('vl-s') ? [scope] : [...scope.querySelectorAll('vl-s')].filter((s) => range.intersectsNode(s));
    const en = list.map((s) => s.getAttribute('data-en') || '').filter(Boolean).join(' ');
    return en || null;
  }

  function onSelectionMouseUp(e) {
    if (e.button !== 0 || lock || saveBox) return;
    if (!settings.quickTranslate || !caps.llm) return;
    if (eventInUi(e)) return;
    let sel, range;
    try {
      sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return;
      range = sel.getRangeAt(0);
    } catch (err) { return; }
    if (inUiNode(range.commonAncestorContainer)) return;
    // Đang gõ trong ô nhập / trình soạn thảo thì không hiện nút (tránh vướng khi bôi đen để sửa chữ)
    if (inEditable(range.commonAncestorContainer)) return;
    const raw = (ptSourceText(sel) || String(sel)).trim();
    if (!raw || raw.length > 1000) return;
    const text = VL.clean(raw, 1000);
    if (!text) return;
    const rects = range.getClientRects();
    const rr = rects.length ? rects[rects.length - 1] : range.getBoundingClientRect();
    if (!rr || (!rr.width && !rr.height)) return;

    const data = {
      text,
      context: selectionContext(text),
      rect: { left: rr.left, top: rr.top, right: rr.right, bottom: rr.bottom }
    };
    hideQuick();
    ensureHost();
    const b = h('button', {
      class: 'qbtn', type: 'button', title: 'Dịch bằng AI', 'aria-label': 'Dịch bằng AI',
      onclick: (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const d = quickData;
        hideQuick();
        if (d) openTranslate(d.text, { context: d.context, rect: d.rect });
      }
    }, I('sparkles', 16));
    quickData = data;
    quickEl = b;
    root.appendChild(b);
    positionQuick();
    quickTimer = setTimeout(hideQuick, 6000);
  }

  /** Gom dữ liệu vùng đang bôi đen để dịch (null nếu không dùng được) */
  function selectionPayload() {
    let sel, range;
    try {
      sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
      range = sel.getRangeAt(0);
    } catch (err) { return null; }
    if (inUiNode(range.commonAncestorContainer)) return null;
    if (inEditable(range.commonAncestorContainer)) return null;
    const raw = (ptSourceText(sel) || String(sel)).trim();
    if (!raw || raw.length > 1000) return null;
    const text = VL.clean(raw, 1000);
    if (!text) return null;
    const rects = range.getClientRects();
    const rr = rects.length ? rects[rects.length - 1] : range.getBoundingClientRect();
    if (!rr || (!rr.width && !rr.height)) return null;
    return { text, context: selectionContext(text), rect: { left: rr.left, top: rr.top, right: rr.right, bottom: rr.bottom } };
  }

  /** Dịch vùng đang bôi đen; trả về true nếu đã mở bong bóng */
  function translateSelection() {
    const d = selectionPayload();
    if (!d) return false;
    hideQuick();
    openTranslate(d.text, { context: d.context, rect: d.rect });
    return true;
  }

  /** Giữ Alt + nhấp đúp vào từ */
  function onDocDblClick(e) {
    if ((settings.translateTrigger || 'altdblclick') !== 'altdblclick') return;
    if (!e.altKey || lock || saveBox || !caps.llm) return;
    if (eventInUi(e)) return;
    if (inEditable(e.target)) return;
    if (!translateSelection()) return;
    e.preventDefault();
  }

  function resetCtrlTap() {
    ctrlDown = false;
    ctrlClean = false;
    ctrlTapAt = 0;
  }

  /** Nhấn Ctrl 2 lần liên tiếp khi đang bôi đen — keydown */
  function onTriggerKeyDown(e) {
    if ((settings.translateTrigger || 'altdblclick') !== 'ctrldouble') {
      if (ctrlDown || ctrlTapAt) resetCtrlTap();
      return;
    }
    if (e.key !== 'Control') { resetCtrlTap(); return; }
    if (e.repeat) return;
    if (eventInUi(e) || lock || saveBox) { resetCtrlTap(); return; }
    ctrlDown = true;
    ctrlClean = true;
  }

  /** Nhấn Ctrl 2 lần liên tiếp khi đang bôi đen — keyup */
  function onTriggerKeyUp(e) {
    if (e.key !== 'Control') return;
    if ((settings.translateTrigger || 'altdblclick') !== 'ctrldouble') { resetCtrlTap(); return; }
    if (!ctrlDown) return;
    const clean = ctrlClean;
    ctrlDown = false;
    ctrlClean = false;
    if (!clean) { ctrlTapAt = 0; return; }
    if (lock || saveBox || !caps.llm) { ctrlTapAt = 0; return; }
    if (eventInUi(e) || inEditable(document.activeElement)) { ctrlTapAt = 0; return; }
    const now = Date.now();
    const prev = ctrlTapAt;
    ctrlTapAt = now;
    if (!prev || now - prev > 400) return;
    if (!translateSelection()) return;
    ctrlTapAt = 0;
  }

  function onDocMouseDown(e) {
    resetCtrlTap(); // chuột chen vào giữa hai lần nhấn Ctrl -> không còn là "nhấn 2 lần"
    if (eventInUi(e)) return; // bấm bên trong shadow root (nút/bong bóng) không tính là bấm ra ngoài
    if (e.target && e.target.localName === 'vl-cap') return; // từ trong phụ đề thuyết minh: dub.js tự lo
    hideQuick();
    closeTranslate();
  }

  /** Vào / thoát toàn màn hình: mọi thứ đổi chỗ, bong bóng cũ không còn đúng vị trí */
  function onFullscreen() {
    hideQuick();
    closeTranslate();
    if (host && host.isConnected) ensureHost();
  }

  function onAnyScroll() {
    if (quickEl) hideQuick();
    if (ocr) updateOcrPos(ocr);
  }

  function onGlobalKey(e) {
    if (e.key !== 'Escape') return;
    const had = !!(quickEl || selLayer || ocr || tr); // có UI của content.js đang mở
    hideQuick();
    if (selLayer) { hideOcrSelection(); return; }
    if (ocr) { closeOcr(); return; }
    if (tr) { closeTranslate(); return; }
    // Không có UI nào của mình để đóng -> nhường Esc cho tính năng dịch trang
    if (!had) {
      try { document.dispatchEvent(new CustomEvent('vl-pt-esc-' + chrome.runtime.id)); } catch (err) {}
    }
  }

  function closeTranslate() {
    if (tr) {
      if (tr.placeTimer) { clearTimeout(tr.placeTimer); tr.placeTimer = null; }
      if (typeof tr.stream?.cancel === 'function') { try { tr.stream.cancel(); } catch (e) { /* bỏ qua */ } }
      if (tr.el.card) tr.el.card.remove();
    }
    tr = null;
  }

  /** Đặt lại bong bóng nhưng tối đa mỗi 150 ms để tránh rung khi text chảy dần. */
  function requestPlace(state) {
    if (!state || tr !== state) return;
    const now = Date.now();
    const wait = 150 - (now - (state.lastPlace || 0));
    if (wait <= 0) {
      if (state.placeTimer) { clearTimeout(state.placeTimer); state.placeTimer = null; }
      state.lastPlace = now;
      placeBubble(state.el.card, state.rect);
    } else if (!state.placeTimer) {
      state.placeTimer = setTimeout(() => {
        state.placeTimer = null;
        if (tr !== state) return;
        state.lastPlace = Date.now();
        placeBubble(state.el.card, state.rect);
      }, wait);
    }
  }

  /** Bản dịch dài: chữ nhỏ hơn + cuộn riêng trong khung để không bị cắt */
  const isLongText = (t) => String(t || '').length > 90;
  function bigText(text) {
    return h('div', { class: isLongText(text) ? 'tbig long' : 'tbig' }, text);
  }

  function placeBubble(card, rect) {
    if (!card) return;
    const m = 8;
    const vw = window.innerWidth, vh = window.innerHeight;
    const w = card.offsetWidth || 360;
    const hgt = card.offsetHeight || 200;
    if (!rect) {
      card.style.left = `${Math.max(m, vw - w - 16)}px`;
      card.style.top = '16px';
      return;
    }
    const left = Math.max(m, Math.min(rect.left, vw - w - m));
    let top = rect.bottom + m;
    if (rect.above && rect.top - hgt - m >= m) top = rect.top - hgt - m; // phụ đề video: ưu tiên hiện phía trên
    if (top + hgt > vh - m) {
      const above = rect.top - hgt - m;
      if (above >= m) top = above;
      else {
        card.style.left = `${Math.max(m, vw - w - 16)}px`;
        card.style.top = '16px';
        return;
      }
    }
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
  }

  /** Chi tiết nhiều dòng: dòng "Nhãn: giá trị" in đậm nhãn */
  function detailBlock(detail) {
    const s = String(detail || '').trim();
    if (!s) return null;
    const box = h('div', { class: 'detail' });
    for (const raw of s.split('\n')) {
      const line = raw.trim();
      if (!line) continue;
      const m = line.match(/^([^:：]{1,30})[:：]\s*(.*)$/);
      if (m && m[2].trim()) box.append(h('div', { class: 'dl' }, h('b', {}, m[1].trim()), ': ', m[2].trim()));
      else box.append(h('div', { class: 'dl' }, line));
    }
    return box;
  }

  function explainLoading() {
    const panel = h('div', { class: 'xpanel' });
    const msg = h('div', { class: 'imsg ai' });
    setMsg(msg, 'ai', `${aiName()} đang giải thích…`, { loading: true });
    panel.append(h('div', { class: 'xhead' }, I('sparkles', 16), 'Giải thích thêm'), msg);
    return panel;
  }

  function fillExplain(panel, r) {
    panel.textContent = '';
    panel.append(h('div', { class: 'xhead' }, I('sparkles', 16), 'Giải thích thêm'));
    if (!r || !r.ok) {
      const msg = h('div', { class: 'imsg' });
      setMsg(msg, 'error', (r && r.error) || `Không giải thích được bằng ${aiName()}.`);
      panel.append(msg);
      return;
    }
    let any = false;
    if (r.nuance) { panel.append(h('div', { class: 'xsect' }, r.nuance)); any = true; }
    const list = (label, items) => {
      if (!Array.isArray(items) || !items.length) return;
      panel.append(h('div', { class: 'xsect' }, h('div', { class: 'xlbl' }, label),
        h('ul', {}, items.map((x) => h('li', {}, String(x))))));
      any = true;
    };
    list('Cụm từ hay đi kèm', r.collocations);
    list('Từ gần nghĩa', r.synonyms);
    if (r.mistakes) {
      panel.append(h('div', { class: 'xsect' }, h('div', { class: 'xlbl' }, 'Lỗi thường gặp'), h('div', {}, r.mistakes)));
      any = true;
    }
    if (Array.isArray(r.examples) && r.examples.length) {
      const wrap = h('div', { class: 'xsect' }, h('div', { class: 'xlbl' }, 'Ví dụ'));
      for (const ex of r.examples) {
        if (!ex || (!ex.en && !ex.vi)) continue;
        wrap.append(h('div', { class: 'xex' }, ex.en || '', ex.vi ? h('span', { class: 'vi' }, ex.vi) : null));
        any = true;
      }
      if (wrap.children.length > 1) panel.append(wrap);
    }
    if (!any) panel.append(h('div', { class: 'xsect' }, 'Không có thêm gì để giải thích.'));
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* thử cách cũ */ }
    try {
      const ta = h('textarea', { value: text });
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  function copyButton(getText) {
    const b = btn('Sao chép', { kind: 'subtle' });
    b.addEventListener('click', async () => {
      const ok = await copyText(getText() || '');
      const span = b.querySelector('span');
      if (!span) return;
      span.textContent = ok ? 'Đã sao chép' : 'Không sao chép được';
      setTimeout(() => { if (span.isConnected) span.textContent = 'Sao chép'; }, 1400);
    });
    return b;
  }

  function explainButton(mkReq, container) {
    const b = btn('Giải thích thêm', { kind: 'discovery', icon: 'sparkles' });
    let panel = null;
    b.addEventListener('click', async () => {
      b.disabled = true;
      if (panel) panel.remove();
      panel = explainLoading();
      container.append(panel);
      placeBubble(tr && tr.el.card, tr && tr.rect);
      const r = await send({ type: 'aiExplain', ...mkReq() });
      if (!panel.isConnected) return;
      fillExplain(panel, r);
      b.disabled = false;
      placeBubble(tr && tr.el.card, tr && tr.rect);
    });
    return b;
  }

  /** Bản dịch thường tắt suy nghĩ cho nhanh; nút này dịch lại đúng đoạn đó, có suy nghĩ (chậm hơn) */
  function deepButton(state, current) {
    if (state.deep || settings.aiNoThink === false) return null;
    return btn('Dịch kỹ hơn', {
      onclick: () => openTranslate(state.text, { context: state.context, rect: state.rect, deep: true, prev: current })
    });
  }

  function renderNoModel(state) {
    const { body, foot } = state.el;
    body.textContent = '';
    body.append(h('div', { class: 'imsg info' }, I('info', 16), h('span', {}, 'Chưa cấu hình mô hình AI')));
    foot.textContent = '';
    foot.append(h('span', { class: 'grow' }), btn('Mở cài đặt AI', {
      kind: 'primary',
      onclick: () => { send({ type: 'openOptions', page: 'ai' }); closeTranslate(); }
    }));
    placeBubble(state.el.card, state.rect);
  }

  function renderTranslateError(state, r) {
    const { body, foot } = state.el;
    body.textContent = '';
    const msg = h('div', { class: 'imsg', 'aria-live': 'polite' });
    setMsg(msg, 'error', (r && r.error) || `Không gọi được ${aiName()}.`);
    body.append(msg);
    foot.textContent = '';
    foot.append(h('span', { class: 'grow' }));
    if (r && r.code === 'no-key') {
      foot.append(btn('Mở cài đặt AI', {
        kind: 'primary',
        onclick: () => { send({ type: 'openOptions', page: 'ai' }); closeTranslate(); }
      }));
    } else if (state.deep) {
      foot.append(btn('Về bản dịch thường', {
        onclick: () => openTranslate(state.text, { context: state.context, rect: state.rect, forceAi: true })
      }));
    }
    placeBubble(state.el.card, state.rect);
  }

  function renderTranslateWord(state, r) {
    const { body, foot } = state.el;
    body.textContent = '';
    const pron = pronRow(() => state.text);
    pron.setAi({ ipa: r.ipaAI, reading: r.reading });
    body.append(pron.row);
    if (r.pos || r.reading) {
      body.append(h('div', { class: 'tmeta' },
        r.pos ? lozenge(r.pos) : null,
        r.reading ? h('span', {}, `đọc: ${r.reading}`) : null));
    }
    if (r.vi) body.append(bigText(r.vi));
    const detail = detailBlock(r.detail);
    if (detail) body.append(detail);
    if (r.example) {
      body.append(h('div', { class: 'example' }, r.example, r.exampleVi ? h('span', { class: 'vi' }, r.exampleVi) : null));
    }

    const save = btn('Lưu vào danh sách', {
      kind: 'primary',
      onclick: () => {
        const pre = {
          vi: r.vi,
          context: state.context,
          extras: { pos: r.pos, ipaAI: r.ipaAI, reading: r.reading, example: r.example, exampleVi: r.exampleVi }
        };
        closeTranslate();
        openSaveBox(state.text, pre);
      }
    });
    foot.textContent = '';
    foot.append(save, h('span', { class: 'grow' }),
      copyButton(() => r.vi),
      deepButton(state, r.vi) || '',
      explainButton(() => ({ en: state.text, vi: r.vi, context: state.context }), body));
    placeBubble(state.el.card, state.rect);
  }

  /** Từ đã có trong danh sách: hiện nghĩa đã lưu, không tốn lượt gọi AI */
  function renderSavedWord(state, w) {
    const { body, foot } = state.el;
    body.textContent = '';
    const pron = pronRow(() => state.text, { readingText: w.reading });
    if (w.ipaAI) pron.setAi({ ipa: w.ipaAI, reading: w.reading });
    body.append(pron.row);
    body.append(h('div', { class: 'tmeta' }, w.pos ? lozenge(w.pos) : null, h('span', {}, 'Đã lưu trong danh sách')));
    body.append(bigText(VL.meanings(w.vi).join(', ') || w.vi));
    if (!state.quick && w.example) {
      body.append(h('div', { class: 'example' }, w.example, w.exampleVi ? h('span', { class: 'vi' }, w.exampleVi) : null));
    }
    foot.textContent = '';
    foot.append(
      btn('Sửa', {
        onclick: () => {
          closeTranslate();
          openSaveBox(state.text, { context: state.context });
        }
      }),
      h('span', { class: 'grow' }),
      copyButton(() => w.vi),
      btn('Dịch bằng AI', {
        onclick: () => openTranslate(state.text, { context: state.context, rect: state.rect, quick: state.quick, forceAi: true })
      }));
    placeBubble(state.el.card, state.rect);
  }

  /** waiting: r là bản dịch máy hiện tạm, AI còn đang dịch. Gọi lại lần nữa thì thay nội dung tại chỗ, không vẽ lại hộp */
  function renderQuickMeaning(state, r, { waiting = false } = {}) {
    const { body, foot } = state.el;
    const first = !state.quickR;
    state.quickR = r;
    if (first) {
      body.textContent = '';
      // Từ/cụm ngắn: loa + phiên âm như bản chi tiết; câu dài: chỉ nút loa (không tra từ điển)
      if (state.text.split(/\s+/).length <= 4) {
        state.pron = pronRow(() => state.text, { readingText: r.reading });
        body.append(state.pron.row);
      } else {
        const b = h('button', {
          class: 'spk', type: 'button', title: 'Nghe đọc (nhấn lần nữa để nghe chậm)', 'aria-label': 'Nghe đọc',
          onclick: () => speak(state.text, b)
        }, I('speaker', 15));
        body.append(h('div', { class: 'pron' }, b));
      }
      state.el.big = bigText(r.vi);
      state.el.src = h('div', { 'aria-live': 'polite' });
      body.append(state.el.big, state.el.src);
      foot.textContent = '';
      foot.append(
        btn('Lưu', {
          kind: 'primary',
          onclick: () => {
            const { vi, reading, source } = state.quickR;
            closeTranslate();
            openSaveBox(state.text, { vi, context: state.context, extras: reading ? { reading } : {}, source, aiFill: true });
          }
        }),
        h('span', { class: 'grow' }),
        copyButton(() => state.quickR.vi),
        btn('Chi tiết', {
          onclick: () => openTranslate(state.text, { context: state.context, rect: state.rect })
        }));
    } else {
      const big = bigText(r.vi);
      state.el.big.replaceWith(big);
      state.el.big = big;
      if (r.reading && state.pron) state.pron.setAi({ reading: r.reading });
    }
    const srcName = MT_NAMES[r.source];
    if (waiting) setMsg(state.el.src, 'info', `${srcName} dịch tạm · AI đang dịch…`, { loading: true });
    else {
      state.el.src.className = 'imsg info';
      state.el.src.textContent = r.aiError ? `${srcName} · AI chưa dịch được: ${r.aiError}`
        : srcName ? `${srcName} · bấm Chi tiết để AI dịch kỹ hơn` : `${aiName()} · bấm Chi tiết để xem giải thích`;
    }
    placeBubble(state.el.card, state.rect);
  }

  /** Vẽ bản dịch chảy dần (field 'translation' hoặc 'vi') + chỉ báo còn đang tải chi tiết. */
  function renderTranslatePartial(state, m) {
    if (tr !== state || !m) return;
    const text = String(m.text || '');
    if (!text) return;
    const { body } = state.el;
    if (!state.partial || !state.partial.line.isConnected) {
      body.textContent = '';
      const line = h('div', { class: 'tbig' });
      const note = h('div', { class: 'imsg ai' });
      setMsg(note, 'ai', 'Đang tải chi tiết…', { loading: true });
      body.append(line, note);
      state.partial = { line, note };
    }
    state.partial.line.textContent = text;
    state.partial.line.classList.toggle('long', isLongText(text));
    requestPlace(state);
  }

  function renderTranslateSentence(state, r) {
    const { body, foot } = state.el;
    body.textContent = '';
    if (r.translation) body.append(bigText(r.translation));
    const detail = detailBlock(r.detail);
    if (detail) body.append(detail);

    if (Array.isArray(r.words) && r.words.length) {
      const list = h('div', { class: 'twords' });
      for (const word of r.words) {
        if (!word || !word.en) continue;
        const sentence = state.text;
        list.append(h('div', { class: 'tword' },
          h('span', { class: 'en' }, word.en),
          h('span', { class: 'vi' }, word.vi ? `– ${word.vi}` : ''),
          btn('+ Lưu', {
            onclick: () => {
              closeTranslate();
              openSaveBox(word.en, { vi: word.vi, context: sentence });
            }
          })));
      }
      if (list.children.length) body.append(list);
    }

    foot.textContent = '';
    foot.append(h('span', { class: 'grow' }),
      copyButton(() => r.translation),
      deepButton(state, r.translation) || '',
      explainButton(() => ({ en: state.text, vi: r.translation, context: state.context }), body));
    placeBubble(state.el.card, state.rect);
  }

  async function openTranslate(text, opts = {}) {
    hideQuick();
    closeTranslate();
    closeOcr();
    if (lock) return;
    const raw = String(!text ? (ptSourceText(window.getSelection()) || String(window.getSelection() || '')) : text).trim();
    if (!raw) return;
    const clean = VL.clean(raw, 1000);
    if (!clean) return;
    const quick = !!opts.quick;
    const deep = !!opts.deep;
    const context = typeof opts.context === 'string' ? VL.clean(opts.context, 400) : selectionContext(clean);
    let rect = opts.rect ? { ...opts.rect } : null;
    if (!rect) { // mở từ menu chuột phải / phím tắt: đặt bong bóng cạnh chữ đang bôi đen
      try {
        const sel = window.getSelection();
        if (sel && sel.rangeCount && !sel.isCollapsed) {
          const rr = sel.getRangeAt(0).getBoundingClientRect();
          if (rr && (rr.width || rr.height)) rect = { left: rr.left, top: rr.top, right: rr.right, bottom: rr.bottom };
        }
      } catch (e) { /* bỏ qua */ }
    }

    closeSaveBox();
    ensureHost();
    const state = { text: clean, context, rect, quick, deep, el: {} };
    tr = state;

    const closeB = h('button', {
      class: 'ibtn', type: 'button', title: 'Đóng (Esc)', 'aria-label': 'Đóng', onclick: closeTranslate
    }, I('close', 16));
    const body = h('div', { class: 'pbody' });
    const foot = h('div', { class: 'pfoot' });
    const card = h('div', { class: quick ? 'tpop quick' : 'tpop', role: 'dialog', 'aria-label': 'Dịch nhanh bằng AI' },
      h('div', { class: 'phead' }, h('h2', { class: 'ptitle' }, clean), closeB), body, foot);
    Object.assign(state.el, { card, body, foot });
    root.appendChild(card);
    placeBubble(card, rect);

    // Từ đã lưu: hiện ngay từ kho, không gọi AI (trừ khi bấm "Dịch bằng AI")
    if (!opts.forceAi && !deep && clean.length <= 120) {
      try {
        const d = await VL.getAll();
        if (tr !== state) return;
        const saved = d.words.find((w) => VL.key(w.en) === VL.key(clean));
        if (saved && saved.vi) return renderSavedWord(state, saved);
      } catch (e) { /* không đọc được kho thì dịch bằng AI như thường */ }
      if (tr !== state) return;
    }

    const msg = h('div', { class: 'imsg', 'aria-live': 'polite' });

    // Dịch nhanh (Alt+W): dịch máy hoặc AI tùy settings.quickSource, background tự chọn; không bắt buộc có mô hình AI
    if (quick) {
      if (lock) { closeTranslate(); return; }
      body.append(msg);
      setMsg(msg, 'info', 'Đang dịch…', { loading: true });
      placeBubble(card, rect);
      state.stream = streamAi({ type: 'aiQuickMeaning', text: clean, context }, (m) => {
        if (tr === state && m.r) renderQuickMeaning(state, m.r, { waiting: true });
      });
      const r = await state.stream;
      if (tr !== state) return;
      if (!r || !r.ok) return renderTranslateError(state, r);
      return renderQuickMeaning(state, r);
    }

    if (!caps.llm) {
      try {
        const d = await VL.getAll();
        if (tr !== state) return;
        settings = d.settings;
        caps = d.caps;
      } catch (e) { /* giữ caps cũ */ }
      if (tr !== state) return;
    }
    if (lock) { closeTranslate(); return; }
    if (!caps.llm) return renderNoModel(state);

    if (deep && opts.prev) body.append(bigText(opts.prev)); // giữ bản cũ để đọc trong lúc chờ
    body.append(msg);

    setMsg(msg, 'ai', deep ? `${aiName()} đang dịch kỹ, lâu hơn bình thường một chút…` : `${aiName()} đang dịch…`, { loading: true });
    placeBubble(card, rect);

    state.stream = streamAi({ type: 'aiTranslate', text: clean, context, deep }, (m) => {
      if (m.field === 'translation' || m.field === 'vi') renderTranslatePartial(state, m);
    });
    const r = await state.stream;
    if (tr !== state) return;
    if (!r || !r.ok) return renderTranslateError(state, r);
    if (r.mode === 'sentence') renderTranslateSentence(state, r);
    else renderTranslateWord(state, r);
  }

  /* ---------- dịch vùng màn hình bằng AI (OCR) ---------- */

  const OCR_FONT = 'system-ui, "Segoe UI", Roboto, Arial, sans-serif';

  function afterTwoFrames() {
    return new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
  }

  const rectBox = (r) => ({ left: r.x, top: r.y, right: r.x + r.w, bottom: r.y + r.h });

  function hideOcrSelection() {
    if (selLayer) selLayer.remove();
    selLayer = null;
  }

  function closeOcr() {
    if (!ocr) return;
    const state = ocr;
    ocr = null;
    removeOcrPending(state);
    for (const key of ['canvas', 'toolbar', 'list']) {
      if (state.el[key]) { state.el[key].remove(); state.el[key] = null; }
    }
    // Ảnh dịch (canvas) được lưu ở state.canvas chứ không phải state.el.canvas
    if (state.canvas) { state.canvas.remove(); state.canvas = null; state.ctx = null; }
    state.img = null;
  }

  /** Lớp phủ chọn vùng: kéo chuột vẽ khung, Esc / chuột phải huỷ */
  function startOcrSelect() {
    if (!alive || lock) return;
    hideQuick();
    closeTranslate();
    closeSaveBox();
    closeOcr();
    hideOcrSelection();
    ensureHost();

    const hint = h('div', { class: 'ocrhint' }, 'Kéo để chọn vùng cần dịch · Esc để huỷ');
    const outline = h('div', { class: 'ocrrect', hidden: true });
    const size = h('div', { class: 'ocrsize', hidden: true });
    const layer = h('div', { class: 'ocrsel' }, hint, outline, size);
    root.appendChild(layer);
    selLayer = layer;

    const st = { x: 0, y: 0, cx: 0, cy: 0, drag: false };
    const paint = () => {
      const left = Math.min(st.x, st.cx), top = Math.min(st.y, st.cy);
      const w = Math.abs(st.cx - st.x), ht = Math.abs(st.cy - st.y);
      outline.hidden = false;
      outline.style.left = `${left}px`;
      outline.style.top = `${top}px`;
      outline.style.width = `${w}px`;
      outline.style.height = `${ht}px`;
      size.hidden = w < 20 && ht < 20;
      size.textContent = `${Math.round(w)} × ${Math.round(ht)}`;
      let sTop = top + ht + 6;
      if (sTop > window.innerHeight - 24) sTop = Math.max(4, top - 26);
      size.style.left = `${Math.max(4, Math.min(left + w - 44, window.innerWidth - 84))}px`;
      size.style.top = `${sTop}px`;
    };

    layer.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.isPrimary === false) return;
      e.preventDefault();
      st.drag = true;
      st.x = st.cx = e.clientX;
      st.y = st.cy = e.clientY;
      try { layer.setPointerCapture(e.pointerId); } catch (err) { /* bỏ qua */ }
      paint();
    });
    layer.addEventListener('pointermove', (e) => {
      if (!st.drag) return;
      st.cx = e.clientX;
      st.cy = e.clientY;
      paint();
    });
    layer.addEventListener('pointerup', () => {
      if (!st.drag) return;
      st.drag = false;
      // Kẹp vùng chọn trong khung nhìn (pointer capture cho phép kéo ra ngoài cửa sổ)
      const vw = window.innerWidth, vh = window.innerHeight;
      const x0 = Math.max(0, Math.min(st.x, st.cx)), y0 = Math.max(0, Math.min(st.y, st.cy));
      const x1 = Math.min(vw, Math.max(st.x, st.cx)), y1 = Math.min(vh, Math.max(st.y, st.cy));
      const rawW = x1 - x0, rawH = y1 - y0;
      hideOcrSelection();
      if (rawW < 12 || rawH < 12) return;
      runOcr({ x: Math.round(x0), y: Math.round(y0), w: Math.round(rawW), h: Math.round(rawH) });
    });
    layer.addEventListener('pointercancel', hideOcrSelection);
    layer.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hideOcrSelection();
    });
  }

  /** Chờ 2 khung hình (để lớp phủ biến mất khỏi ảnh chụp), rồi nhờ background chụp vùng */
  async function runOcr(rect) {
    if (!alive) return;
    await afterTwoFrames();
    if (!alive || lock) return;

    const state = { status: 'loading', rect, sx: window.scrollX, sy: window.scrollY, mode: 'vi', el: {} };
    ocr = state;

    if (!caps.llm) {
      try {
        const d = await VL.getAll();
        if (ocr !== state) return;
        settings = d.settings;
        caps = d.caps;
      } catch (e) { /* giữ caps cũ */ }
      if (ocr !== state) return;
    }
    if (!caps.llm) return renderOcrNoModel(state);

    const pending = send({
      type: 'aiOcr',
      rect: { x: rect.x, y: rect.y, w: rect.w, h: rect.h },
      dpr: window.devicePixelRatio || 1,
      vw: window.innerWidth,
      vh: window.innerHeight
    });
    // Thẻ chờ + khung viền chỉ hiện sau 250 ms để không lọt vào ảnh chụp
    state.timer = setTimeout(() => {
      state.timer = null;
      if (ocr !== state || state.status !== 'loading') return;
      showOcrLoading(state);
    }, 250);

    const r = await pending;
    if (state.timer) { clearTimeout(state.timer); state.timer = null; }
    if (ocr !== state) return;
    if (!r || !r.ok) return renderOcrError(state, r);
    renderOcr(state, r);
  }

  function makeOcrCard() {
    ensureHost();
    const body = h('div', { class: 'pbody' });
    const foot = h('div', { class: 'pfoot' });
    const closeB = h('button', {
      class: 'ibtn', type: 'button', title: 'Đóng (Esc)', 'aria-label': 'Đóng', onclick: closeOcr
    }, I('close', 16));
    const card = h('div', { class: 'tpop ocrbox', role: 'dialog', 'aria-label': 'Dịch vùng chọn' },
      h('div', { class: 'phead' }, h('h2', { class: 'ptitle' }, 'Dịch vùng chọn'), closeB), body, foot);
    root.appendChild(card);
    return { card, body, foot };
  }

  function showOcrLoading(state) {
    const { card, body } = makeOcrCard();
    state.el.card = card;
    const msg = h('div', { class: 'imsg ai', 'aria-live': 'polite' });
    setMsg(msg, 'ai', `${aiName()} đang đọc ảnh…`, { loading: true });
    body.append(msg);
    placeBubble(card, rectBox(state.rect));
    const f = h('div', { class: 'ocrframe' });
    f.style.left = `${state.rect.x}px`;
    f.style.top = `${state.rect.y}px`;
    f.style.width = `${state.rect.w}px`;
    f.style.height = `${state.rect.h}px`;
    root.appendChild(f);
    state.el.frame = f;
  }

  function removeOcrPending(state) {
    if (!state) return;
    if (state.timer) { clearTimeout(state.timer); state.timer = null; }
    if (state.el.frame) { state.el.frame.remove(); state.el.frame = null; }
    if (state.el.card) { state.el.card.remove(); state.el.card = null; }
  }

  function renderOcrNoModel(state) {
    removeOcrPending(state);
    state.status = 'error';
    const { card, body, foot } = makeOcrCard();
    state.el.card = card;
    body.append(h('div', { class: 'imsg info' }, I('info', 16), h('span', {}, 'Chưa cấu hình mô hình AI')));
    foot.append(h('span', { class: 'grow' }), btn('Mở cài đặt AI', {
      kind: 'primary',
      onclick: () => { send({ type: 'openOptions', page: 'ai' }); closeOcr(); }
    }));
    placeBubble(card, rectBox(state.rect));
  }

  function renderOcrError(state, r) {
    removeOcrPending(state);
    state.status = 'error';
    const { card, body, foot } = makeOcrCard();
    state.el.card = card;
    const msg = h('div', { class: 'imsg', 'aria-live': 'polite' });
    setMsg(msg, 'error', (r && r.error) || `Không dịch được vùng đã chọn bằng ${aiName()}.`);
    body.append(msg);
    foot.append(h('span', { class: 'grow' }));
    if (r && (r.code === 'no-vision' || r.code === 'no-key')) {
      foot.append(btn('Mở cài đặt AI', {
        kind: 'primary',
        onclick: () => { send({ type: 'openOptions', page: 'ai' }); closeOcr(); }
      }));
    }
    placeBubble(card, rectBox(state.rect));
  }

  function loadOcrImage(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function ocrIou(a, b) {
    const iw = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const ih = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));
    const inter = iw * ih;
    if (!inter) return 0;
    const areaA = Math.max(0, a[3] - a[1]) * Math.max(0, a[2] - a[0]);
    const areaB = Math.max(0, b[3] - b[1]) * Math.max(0, b[2] - b[0]);
    return inter / (areaA + areaB - inter || 1);
  }

  /** Tự chuyển sang Danh sách: không box hợp lệ, quá nhiều box chồng nhau, hoặc vùng quá nhỏ */
  function ocrShouldList(state) {
    const boxes = state.blocks
      .map((b) => b.box)
      .filter((box) => Array.isArray(box) && box.length === 4 && box[2] > box[0] && box[3] > box[1]);
    if (!boxes.length) return true;
    if (state.rect.w < 60 || state.rect.h < 24) return true;
    let pairs = 0, overlap = 0;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        pairs++;
        if (ocrIou(boxes[i], boxes[j]) > 0.5) overlap++;
      }
    }
    return pairs > 0 && overlap / pairs > 0.4;
  }

  /** Lấy màu trung vị của các pixel viền ngoài box */
  function sampleOcrColor(data, W, H, x0, y0, x1, y1, pad) {
    const xs = Math.max(0, Math.floor(x0) - pad), xe = Math.min(W - 1, Math.ceil(x1) + pad);
    const ys = Math.max(0, Math.floor(y0) - pad), ye = Math.min(H - 1, Math.ceil(y1) + pad);
    const rs = [], gs = [], bs = [];
    const take = (x, y) => {
      const i = (y * W + x) * 4;
      rs.push(data[i]); gs.push(data[i + 1]); bs.push(data[i + 2]);
    };
    for (let x = xs; x <= xe; x++) { take(x, ys); if (ye !== ys) take(x, ye); }
    for (let y = ys + 1; y < ye; y++) { take(xs, y); if (xe !== xs) take(xe, y); }
    if (!rs.length) return null;
    const med = (arr) => { arr.sort((p, q) => p - q); return arr[arr.length >> 1]; };
    return [med(rs), med(gs), med(bs)];
  }

  /**
   * AI đoán khung chữ lệch vài px tới nửa dòng: nắn khung theo nét chữ thật trong ảnh.
   * Nét chữ = chỗ độ sáng đổi đột ngột theo chiều ngang (dùng được cả trên nền chuyển màu; đường kẻ ngang bị bỏ qua).
   * Trả { x0, y0, x1, y1, lineH, room } (px ảnh; room = chỗ trống bên phải), hoặc null nếu không thấy chữ.
   */
  function snapOcrBox(data, W, H, b, scale) {
    const lum = (x, y) => { const i = (y * W + x) * 4; return (data[i] * 3 + data[i + 1] * 6 + data[i + 2]) / 10; };
    const edge = (x, y) => Math.abs(lum(x + 1, y) - lum(x, y)) > 22;
    const bh = b.y1 - b.y0, m = Math.max(4 * scale, Math.min(bh * 0.6, 14 * scale));
    const xa = Math.max(0, Math.floor(b.x0)), xb = Math.min(W - 2, Math.ceil(b.x1));
    const ya = Math.max(0, Math.floor(b.y0 - m)), yb = Math.min(H - 1, Math.ceil(b.y1 + m));
    const runs = [];
    let cur = null;
    for (let y = ya; y <= yb; y++) {
      let n = 0;
      for (let x = xa; x <= xb && n < 2; x++) if (edge(x, y)) n++;
      if (n >= 2) {
        if (cur && y - cur.b <= 1 + Math.round(scale)) cur.b = y;
        else runs.push(cur = { a: y, b: y });
      }
    }
    const lines = runs.filter((r) => r.b - r.a + 1 >= 5 * scale)
      .map((r) => ({ ...r, h: r.b - r.a + 1, over: Math.min(r.b + 1, b.y1) - Math.max(r.a, b.y0) }));
    if (!lines.length) return null;
    let pick = lines.filter((r) => r.over >= r.h * 0.5);
    if (!pick.length) pick = [lines.reduce((p, r) => (r.over > p.over ? r : p))];
    const y0 = pick[0].a, y1 = pick[pick.length - 1].b + 1;
    const hs = pick.map((r) => r.h).sort((p, q) => p - q), lineH = hs[hs.length >> 1];

    const ink = (x) => { for (const r of pick) for (let y = r.a; y <= r.b; y++) if (edge(x, y)) return true; return false; };
    const gap = lineH * 0.8;
    let x0 = xa, x1 = xb;
    while (x0 < x1 && !ink(x0)) x0++;
    while (x1 > x0 && !ink(x1)) x1--;
    for (let x = x0 - 1; x >= 0 && x0 - x <= gap; x--) if (ink(x)) x0 = x;
    for (let x = x1 + 1; x < W - 1 && x - x1 <= gap; x++) if (ink(x)) x1 = x;
    let free = x1 + 1;
    while (free < W - 1 && free - x1 < (x1 - x0) * 0.6 && !ink(free)) free++;
    return { x0, y0, x1: x1 + 2, y1, lineH, room: Math.max(0, free - x1 - gap) };
  }

  /** Dòng chữ gốc nằm sát một khối, thẳng lề trái mà không khối nào che: coi là dòng AI bỏ sót khung, gộp vào khối đó */
  function growOcrBoxes(data, W, H, boxes, scale) {
    const hit = (a, b) => Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) && Math.min(a.y1, b.y1) > Math.max(a.y0, b.y0);
    for (const p of boxes) {
      if (!p || !p.lineH) continue;
      for (const up of [true, false]) {
        for (let n = 0; n < 4; n++) {
          const L = p.lineH, y0 = up ? p.y0 - L * 1.7 : p.y1 + L * 0.2;
          if (y0 + L * 1.5 < 0 || y0 > H) break;
          const c = snapOcrBox(data, W, H, { x0: p.x0, x1: p.x1, y0, y1: y0 + L * 1.5 }, scale);
          if (!c) break;
          const gap = up ? p.y0 - c.y1 : c.y0 - p.y1;
          if (gap < 0 || gap > L * 1.1 || c.lineH < L * 0.7 || c.lineH > L * 1.4 || Math.abs(c.x0 - p.x0) > L) break;
          if (boxes.some((q) => q && q !== p && hit(q, c))) break;
          p.y0 = Math.min(p.y0, c.y0); p.y1 = Math.max(p.y1, c.y1); p.x1 = Math.max(p.x1, c.x1); p.room = Math.min(p.room, c.room);
        }
      }
    }
  }

  function wrapOcrText(ctx, text, maxW) {
    const out = [];
    for (const para of String(text || '').split('\n')) {
      const words = para.split(/\s+/).filter(Boolean);
      if (!words.length) { out.push(''); continue; }
      let line = '';
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(test).width > maxW) { out.push(line); line = word; }
        else line = test;
      }
      if (line) out.push(line);
    }
    return out;
  }

  function ellipsizeOcr(ctx, line, maxW) {
    if (ctx.measureText(line).width <= maxW) return line;
    let s = line;
    while (s.length > 1 && ctx.measureText(`${s}…`).width > maxW) s = s.slice(0, -1);
    return `${s}…`;
  }

  function drawOcrBlocks(state, ctx) {
    const W = state.width, H = state.height;
    const scale = W / Math.max(1, state.rect.w);
    const pad = Math.max(1, Math.round(2 * scale));
    const colOf = (i) => state.colors[i] || [255, 255, 255];
    // Tô hết nền trước rồi mới viết chữ, để nền khối sau không đè lên chữ khối trước
    state.boxes.forEach((p, i) => {
      if (!p) return;
      const col = colOf(i);
      ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
      ctx.fillRect(p.x0 - pad, p.y0 - pad, p.x1 - p.x0 + pad * 2, p.y1 - p.y0 + pad * 2);
    });
    for (let i = 0; i < state.blocks.length; i++) {
      const b = state.blocks[i], p = state.boxes[i];
      if (!b || !p) continue;
      const { x0, y0 } = p, bh = p.y1 - y0, bw = Math.min(W - x0, p.x1 - x0 + (p.room || 0));
      const col = colOf(i);
      const text = String(b.vi || b.en || '').trim();
      if (!text) continue;
      const lum = (0.2126 * col[0] + 0.7152 * col[1] + 0.0722 * col[2]) / 255;
      ctx.fillStyle = lum > 0.55 ? '#111' : '#fff';
      ctx.textBaseline = 'top';
      const enLines = Math.max(1, String(b.en || '').split('\n').length);
      const minFs = Math.max(9 * scale, 1);
      // Bản dịch dài hơn bản gốc: được dùng thêm tối đa 2 dòng trống bên dưới, miễn không chạm khối khác
      let maxH = bh * 1.3;
      if (p.lineH) {
        const below = state.boxes.filter((q) => q && q !== p && q.y0 >= p.y1 && q.x0 < x0 + bw && q.x1 > x0).map((q) => q.y0 - pad);
        maxH = Math.max(maxH, Math.min(H, bh + y0 + p.lineH * 3, ...below) - y0);
      }
      let fs = Math.max(minFs, p.lineH ? p.lineH / (/[gjpqy(),;]/.test(b.en) ? 0.97 : 0.74)
        : Math.min((bh / enLines) * 0.8, bh * 0.95)); // lineH = chiều cao nét chữ gốc; chữ không có đuôi (On, Off) thì nét chỉ cao ~3/4 cỡ chữ
      let lines, lh, maxLines;
      for (;;) {
        ctx.font = `${fs}px ${OCR_FONT}`;
        lines = wrapOcrText(ctx, text, bw);
        lh = fs * 1.25;
        maxLines = Math.max(1, Math.floor(maxH / lh));
        if (lines.length <= maxLines || fs <= minFs) break;
        fs = Math.max(minFs, fs - Math.max(0.5, fs * 0.08));
      }
      if (lines.length > maxLines) {
        lines = lines.slice(0, maxLines);
        lines[maxLines - 1] = ellipsizeOcr(ctx, `${lines[maxLines - 1]} …`, bw); // luôn báo là còn chữ bị cắt
      }
      const totalH = lines.length * lh;
      let ty = y0 + (bh - totalH) / 2; // 1 dòng: canh giữa nét chữ gốc
      if (lines.length > 1 && (ty < y0 || ty + totalH > y0 + maxH)) ty = y0;
      for (let n = 0; n < lines.length; n++) ctx.fillText(lines[n], x0, ty + n * lh);
    }
  }

  function paintOcr(state) {
    if (!state.canvas || !state.ctx) return;
    const ctx = state.ctx;
    ctx.clearRect(0, 0, state.canvas.width, state.canvas.height);
    ctx.drawImage(state.img, 0, 0);
    if (state.mode === 'vi') drawOcrBlocks(state, ctx);
  }

  function buildOcrExport(state) {
    const c = document.createElement('canvas');
    c.width = state.width;
    c.height = state.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(state.img, 0, 0);
    drawOcrBlocks(state, ctx);
    return c;
  }

  function canvasBlob(canvas) {
    return new Promise((resolve) => {
      try { canvas.toBlob((b) => resolve(b), 'image/png'); } catch (e) { resolve(null); }
    });
  }

  async function copyOcrImage(state) {
    if (typeof ClipboardItem === 'undefined' || !navigator.clipboard || !navigator.clipboard.write) return false;
    const blob = await canvasBlob(buildOcrExport(state));
    if (!blob) return false;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return true;
    } catch (e) { return false; }
  }

  async function downloadOcrImage(state) {
    const blob = await canvasBlob(buildOcrExport(state));
    if (!blob) return false;
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: `vocab-lock-dich-${Date.now()}.png` });
    a.style.display = 'none';
    (document.body || document.documentElement).appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  }

  /** Nút hành động đổi nhãn tạm thời để báo kết quả */
  function ocrActionButton(label, run) {
    const b = btn(label, { kind: 'subtle' });
    b.addEventListener('click', async () => {
      if (b.disabled) return;
      b.disabled = true;
      let result = '';
      try { result = await run(); } catch (e) { result = ''; }
      b.disabled = false;
      const span = b.querySelector('span');
      if (!span || !result) return;
      span.textContent = result;
      setTimeout(() => { if (span.isConnected) span.textContent = label; }, 1600);
    });
    return b;
  }

  function makeOcrToolbar(state) {
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Chế độ hiển thị bản dịch' });
    state.el.modeBtns = {};
    for (const [key, label] of [['vi', 'Bản dịch'], ['src', 'Gốc'], ['list', 'Danh sách']]) {
      const b = h('button', { type: 'button', class: key === state.mode ? 'on' : '', onclick: () => setOcrMode(state, key) }, label);
      state.el.modeBtns[key] = b;
      seg.append(b);
    }
    const copyImg = ocrActionButton('Sao chép ảnh', async () => {
      const ok = await copyOcrImage(state);
      if (ok) return 'Đã sao chép';
      const dl = await downloadOcrImage(state);
      return dl ? 'Đã tải ảnh' : 'Không xuất được';
    });
    const saveImg = btn('Tải ảnh', {
      kind: 'subtle', icon: 'download',
      onclick: () => { downloadOcrImage(state); }
    });
    const copyTextB = ocrActionButton('Sao chép chữ', async () => {
      const text = (state.fullVi || state.fullText || '').trim();
      if (!text) return 'Không có chữ';
      return (await copyText(text)) ? 'Đã sao chép' : 'Không sao chép được';
    });
    const closeB = h('button', {
      class: 'ibtn', type: 'button', title: 'Đóng (Esc)', 'aria-label': 'Đóng', onclick: closeOcr
    }, I('close', 16));
    const bar = h('div', { class: 'ocrtop', role: 'toolbar', 'aria-label': 'Công cụ dịch vùng' },
      seg, copyImg, saveImg, copyTextB, closeB);
    root.appendChild(bar);
    state.el.toolbar = bar;
    return bar;
  }

  function setOcrMode(state, mode) {
    state.mode = mode;
    for (const [k, b] of Object.entries(state.el.modeBtns || {})) b.className = k === mode ? 'on' : '';
    if (state.canvas) state.canvas.style.display = mode === 'list' ? 'none' : 'block';
    if (mode === 'list') {
      if (!state.el.list) {
        state.el.list = buildOcrList(state);
        root.appendChild(state.el.list);
      }
      state.el.list.hidden = false;
    } else {
      if (state.el.list) state.el.list.hidden = true;
      paintOcr(state);
    }
    placeOcrToolbar(state);
  }

  function buildOcrList(state) {
    const el = h('div', { class: 'ocrlist', role: 'dialog', 'aria-label': 'Danh sách bản dịch' });
    const body = h('div', {});
    const pairs = state.blocks.filter((b) => String(b.en || '').trim() || String(b.vi || '').trim());
    if (pairs.length) {
      const wrap = h('div', { class: 'ocrpairs' });
      for (const b of pairs) {
        wrap.append(h('div', { class: 'ocrpair' },
          h('div', { class: 'en' }, b.en || ''),
          h('div', { class: 'vi' }, b.vi || '')));
      }
      body.append(wrap);
    } else {
      body.append(h('div', { class: 'ocrnone' }, 'Không thấy chữ nào trong vùng đã chọn.'));
    }
    if (state.words.length) {
      const words = h('div', { class: 'twords' }, h('div', { class: 'prompt' }, 'Từ nên học'));
      for (const w of state.words) {
        words.append(h('div', { class: 'tword' },
          h('span', { class: 'en' }, w.en),
          h('span', { class: 'vi' }, w.vi ? `– ${w.vi}` : ''),
          btn('+ Lưu', {
            onclick: () => {
              const context = String(state.fullText || '').slice(0, 400);
              closeOcr();
              openSaveBox(w.en, { vi: w.vi, context });
            }
          })));
      }
      body.append(words);
    }
    el.append(body);
    const foot = h('div', { class: 'pfoot' }, h('span', { class: 'grow' }));
    if (String(state.fullText || '').trim() && caps.llm) {
      foot.append(explainButton(() => ({ en: state.fullText, vi: state.fullVi, context: '' }), body));
    }
    el.append(foot);
    return el;
  }

  function updateOcrPos(state) {
    if (!state) return;
    const dx = window.scrollX - state.sx, dy = window.scrollY - state.sy;
    if (state.canvas) {
      state.canvas.style.left = `${state.rect.x - dx}px`;
      state.canvas.style.top = `${state.rect.y - dy}px`;
    }
    if (state.el.frame) {
      state.el.frame.style.left = `${state.rect.x - dx}px`;
      state.el.frame.style.top = `${state.rect.y - dy}px`;
    }
    if (state.el.toolbar) placeOcrToolbar(state);
  }

  function placeOcrToolbar(state) {
    const bar = state.el.toolbar;
    if (!bar) return;
    const m = 8, vw = window.innerWidth, vh = window.innerHeight;
    const dx = window.scrollX - state.sx, dy = window.scrollY - state.sy;
    const vx = state.rect.x - dx, vy = state.rect.y - dy;
    const bw = bar.offsetWidth, bh = bar.offsetHeight;
    const left = Math.max(m, Math.min(vx, vw - bw - m));
    let top = vy + state.rect.h + m;
    if (top + bh > vh - m) {
      const above = vy - bh - m;
      top = above >= m ? above : Math.max(m, Math.min(top, vh - bh - m));
    }
    bar.style.left = `${left}px`;
    bar.style.top = `${top}px`;
    const list = state.el.list;
    if (list && state.mode === 'list' && !list.hidden) {
      const lw = list.offsetWidth, lh = list.offsetHeight;
      let ltop = top + bh + m;
      if (ltop + lh > vh - m) ltop = top - lh - m;
      if (ltop < m) ltop = Math.max(m, vh - lh - m);
      list.style.left = `${Math.max(m, Math.min(left, vw - lw - m))}px`;
      list.style.top = `${ltop}px`;
    }
  }

  async function renderOcr(state, r) {
    removeOcrPending(state);
    const img = await loadOcrImage(r.image);
    if (ocr !== state) return;
    if (!img) return renderOcrError(state, { error: 'Không đọc được ảnh vùng đã chọn.' });

    state.status = 'done';
    state.img = img;
    state.width = img.naturalWidth || r.width || 1;
    state.height = img.naturalHeight || r.height || 1;
    state.scale = state.width / Math.max(1, state.rect.w);
    state.blocks = (Array.isArray(r.blocks) ? r.blocks : []).filter((b) => b && typeof b === 'object');
    state.words = (Array.isArray(r.words) ? r.words : []).filter((w) => w && w.en);
    state.fullText = typeof r.fullText === 'string' ? r.fullText : state.blocks.map((b) => b.en || '').filter(Boolean).join('\n');
    state.fullVi = typeof r.fullVi === 'string' ? r.fullVi : state.blocks.map((b) => b.vi || '').filter(Boolean).join('\n');
    state.mode = ocrShouldList(state) ? 'list' : 'vi';

    const canvas = h('canvas', { class: 'ocrlayer', 'aria-hidden': 'true' });
    canvas.width = state.width;
    canvas.height = state.height;
    canvas.style.width = `${state.rect.w}px`;
    canvas.style.height = `${state.rect.h}px`;
    state.canvas = canvas;
    state.ctx = canvas.getContext('2d');
    state.ctx.drawImage(img, 0, 0);
    let pixels = null;
    try { pixels = state.ctx.getImageData(0, 0, state.width, state.height); } catch (e) { pixels = null; }
    const pad = Math.max(1, Math.round(2 * state.scale));
    state.boxes = state.blocks.map((b) => {
      if (!Array.isArray(b.box) || b.box.length !== 4) return null;
      const [ymin, xmin, ymax, xmax] = b.box;
      const p = { x0: (xmin / 1000) * state.width, y0: (ymin / 1000) * state.height, x1: (xmax / 1000) * state.width, y1: (ymax / 1000) * state.height };
      if (p.x1 - p.x0 < 1 || p.y1 - p.y0 < 1) return null;
      return (pixels && snapOcrBox(pixels.data, state.width, state.height, p, state.scale)) || p;
    });
    if (pixels) growOcrBoxes(pixels.data, state.width, state.height, state.boxes, state.scale);
    state.colors = state.boxes.map((p) => (pixels && p
      && sampleOcrColor(pixels.data, state.width, state.height, p.x0, p.y0, p.x1, p.y1, pad)) || [255, 255, 255]);
    pixels = null;

    root.appendChild(canvas);
    updateOcrPos(state);
    makeOcrToolbar(state);
    setOcrMode(state, state.mode);
  }

  /* ---------- đồng bộ trạng thái với storage ---------- */

  async function sync() {
    if (!alive) return;
    let d;
    try { d = await VL.getAll(); } catch (e) { return teardown(); }
    settings = d.settings;
    caps = d.caps;
    const pq = d.pendingQuiz;
    if (!pq) return hideLock();
    const w = d.words.find((x) => x.id === pq.wordId);
    if (!w) {
      hideLock();
      send({ type: 'quizSkip' });
      return;
    }
    if (lock && lock.phase === 'done' && lock.wordId === w.id) return; // đang ở màn "đúng rồi"
    closeSaveBox();
    showLock(pq, w);
  }

  function scheduleSync() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(sync, 40);
  }

  function onStorage(changes, area) {
    if (area !== 'local') return;
    if (changes.pendingQuiz || changes.words || changes.settings || changes.aiCaps) scheduleSync();
  }

  function onMsg(msg, sender, sendResponse) {
    if (!msg) return;
    if (msg.type === 'openSaveBox') {
      openSaveBox(msg.text);
      sendResponse({ ok: true });
    } else if (msg.type === 'openTranslate') {
      const line = window.VLUI.caption; // đang có phụ đề của Vocab Lock trên YouTube
      if (msg.quick && !msg.text && line && !String(window.getSelection() || '').trim()) line();
      else openTranslate(ptSourceText(window.getSelection()) || msg.text, { quick: !!msg.quick });
      sendResponse({ ok: true });
    } else if (msg.type === 'startOcr') {
      startOcrSelect();
      sendResponse({ ok: true });
    }
  }

  /** Cho dub.js (cùng thế giới script) mở đúng hộp dịch nhanh của Alt+W cho từ trong phụ đề */
  window.VLUI = {
    quick: (text, context, rect) => openTranslate(text, { quick: true, context, rect }),
    /** Chỉ đóng hộp dịch nhanh, không đụng hộp Chi tiết / Lưu từ đang mở */
    close() { if (tr && tr.quick) closeTranslate(); },
    /** '' = không mở gì; 'quick' = hộp dịch nhanh; 'more' = người dùng đang xem Chi tiết, lưu từ hoặc dịch vùng */
    get mode() { return saveBox || ocr || selLayer || (tr && !tr.quick) ? 'more' : tr ? 'quick' : ''; },
    get host() { return host; },
    /** dub.js gán: Alt + W mà trang không có chữ nào bôi đen thì dịch dòng phụ đề đang hiện */
    caption: null
  };

  function teardown() {
    if (!alive) return;
    alive = false;
    hideQuick();
    closeTranslate();
    hideOcrSelection();
    closeOcr();
    hideLock();
    closeSaveBox();
    for (const t of BLOCKED) window.removeEventListener(t, guard, true);
    document.removeEventListener('mouseup', onSelectionMouseUp, true);
    document.removeEventListener('mousedown', onDocMouseDown, true);
    document.removeEventListener('dblclick', onDocDblClick, true);
    document.removeEventListener('keydown', onGlobalKey, true);
    document.removeEventListener('keydown', onTriggerKeyDown, true);
    document.removeEventListener('keyup', onTriggerKeyUp, true);
    window.removeEventListener('scroll', onAnyScroll, true);
    document.removeEventListener('fullscreenchange', onFullscreen);
    document.removeEventListener(TEARDOWN_EVT, teardown);
    try { chrome.storage.onChanged.removeListener(onStorage); } catch (e) {}
    try { chrome.runtime.onMessage.removeListener(onMsg); } catch (e) {}
    if (rootObserver) rootObserver.disconnect();
    clearTimeout(syncTimer);
    if (host) host.remove();
  }

  for (const t of BLOCKED) window.addEventListener(t, guard, { capture: true, passive: false });
  document.addEventListener('mouseup', onSelectionMouseUp, true);
  document.addEventListener('mousedown', onDocMouseDown, true);
  document.addEventListener('dblclick', onDocDblClick, true);
  document.addEventListener('keydown', onGlobalKey, true);
  document.addEventListener('keydown', onTriggerKeyDown, true);
  document.addEventListener('keyup', onTriggerKeyUp, true);
  window.addEventListener('scroll', onAnyScroll, true);
  document.addEventListener('fullscreenchange', onFullscreen);
  document.addEventListener(TEARDOWN_EVT, teardown);
  chrome.storage.onChanged.addListener(onStorage);
  chrome.runtime.onMessage.addListener(onMsg);

  function whenRoot(cb) {
    if (document.documentElement) return cb();
    const o = new MutationObserver(() => {
      if (document.documentElement) { o.disconnect(); cb(); }
    });
    o.observe(document, { childList: true });
  }

  whenRoot(() => {
    sync();
    rootObserver = new MutationObserver(() => {
      if ((lock || saveBox || tr || quickEl || ocr || selLayer) && host && !host.isConnected) ensureHost();
    });
    rootObserver.observe(document.documentElement, { childList: true });
  });
})();

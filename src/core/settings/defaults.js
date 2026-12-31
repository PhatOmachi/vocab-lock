/* Cài đặt mặc định và chuẩn hoá cài đặt đã lưu */

export const DEFAULT_MODES = {
  meaning: true,   // EN -> nghĩa tiếng Việt (miễn phí)
  reverse: false,  // nghĩa tiếng Việt -> EN (miễn phí)
  choice: false,   // trắc nghiệm 4 đáp án (miễn phí, cần >= 4 từ)
  cloze: false,    // điền từ vào câu (dùng câu ví dụ đã lưu, hoặc AI tạo câu mới)
  speak: false     // đọc to từ, Deepgram nhận diện (cần Deepgram + micro)
};

export const DEFAULT_SETTINGS = {
  enabled: true,
  minMinutes: 10,
  maxMinutes: 30,
  ignoreAccents: true,
  autoLearnStreak: 0,
  accent: 'us',
  autoSpeak: false,
  pauseMedia: true,     // tạm dừng video/nhạc khi hỏi, trả lời xong tự phát tiếp
  modes: { ...DEFAULT_MODES },
  aiAutoFill: true,    // AI: tự điền nghĩa khi mở hộp lưu từ
  aiGrade: true,       // AI: chấm mềm khi câu trả lời không khớp chữ
  voiceAnswer: false,  // Deepgram: hiện nút micro để trả lời bằng giọng nói
  translateStyle: 'natural',      // key của TRANSLATE_STYLES
  translateInstructions: '',      // hướng dẫn thêm do người dùng tự viết (tối đa 1000 ký tự)
  translateTemplate: '',          // '' = dùng DEFAULT_TRANSLATE_TEMPLATE
  quickTranslate: true,           // hiện nút Dịch nhỏ cạnh chữ vừa bôi đen (khi đã cấu hình AI)
  translateApplyToFill: true,     // áp dụng phong cách dịch cho "Tự điền khi lưu từ"
  translateTrigger: 'altdblclick', // 'altdblclick' = giữ Alt + nhấp đúp vào từ; 'ctrldouble' = nhấn Ctrl 2 lần khi đang bôi đen; 'off'
  aiNoThink: true,                // AI: yêu cầu model tắt/giảm "suy nghĩ" để trả lời nhanh hơn
  quickSource: 'mt',              // Alt+W: 'mt' = Microsoft/Google trước; 'ai' = AI của bạn trước (hiểu ngữ cảnh)
  pageTrMode: 'a',                // Dịch trang: 'a' = thay chữ gốc bằng tiếng Việt; 'b' = song ngữ
  pageTrMaxBlocks: 300,           // Dịch trang: trần số khối dịch mỗi lần bật
  dubSource: 'youtube',           // Lời thoại lấy từ: 'youtube' = phụ đề của YouTube; 'auto' = phụ đề của kênh, còn lại thì nghe; 'listen' = luôn nghe
  dubEar: 'deepgram',             // Ai nghe tiếng video: 'deepgram', hoặc 'server' = máy chủ nghe của người dùng
  dubVoice: 'edge-female',        // Thuyết minh YouTube: 'edge-female' = Hoài My, 'edge-male' = Nam Minh, 'tts' = máy chủ TTS của người dùng
  dubEdgeVoice: 'edge-female',    // Thuyết minh: giọng Edge đọc thay khi máy chủ TTS lỗi (= giọng Edge chọn gần nhất)
  dubOrigVolume: 15,              // Thuyết minh: % âm lượng tiếng gốc (0–50)
  dubRate: 0,                     // Thuyết minh: tốc độ đọc người dùng chọn (0.5–2); 0 = tự động theo hình
  dubMaxRate: 1.4,                // Thuyết minh: đọc nhanh nhất bao nhiêu khi để tự động (1–2)
  dubCapEn: true,                 // Phụ đề của Vocab Lock trên YouTube: dòng tiếng Anh
  dubCapVi: false,                // như trên: dòng tiếng Việt (bật tắt độc lập với dòng tiếng Anh)
  dubCapFont: '',                 // Phụ đề khi thuyết minh: tên phông trên máy; '' = theo YouTube
  dubCapSize: 100,                // Phụ đề: % so với cỡ chữ người xem đặt trong YouTube (50–300)
  dubCapAlign: 'center',          // Phụ đề: 'center' | 'left' | 'right'
  deepgramVoice: 'aura-2-thalia-en' // Giọng Deepgram Aura đọc câu ở popover soi câu
};

/** Phong cách dịch — prompt gửi cho model (tiếng Anh), nhãn hiển thị bằng tiếng Việt */
export const TRANSLATE_STYLES = {
  natural:   { label: 'Tự nhiên, dễ hiểu', desc: 'Mặc định — dịch như người Việt nói, không dịch word-by-word',
               prompt: 'Translate naturally, the way a native Vietnamese speaker would say it. Avoid word-by-word translation.' },
  concise:   { label: 'Ngắn gọn', desc: '1–2 nghĩa ngắn, giải thích tối đa 1 câu',
               prompt: 'Be very brief: at most 2 short meanings and at most one short sentence per template line.' },
  dictionary:{ label: 'Chi tiết kiểu từ điển', desc: 'Các nghĩa chính, sắc thái, cụm từ hay đi kèm',
               prompt: 'Write like a learner\'s dictionary: main senses, register (formal/informal), common collocations.' },
  casual:    { label: 'Đời thường, thân mật', desc: 'Tiếng Việt nói hằng ngày',
               prompt: 'Use everyday, casual spoken Vietnamese.' },
  technical: { label: 'Chuyên ngành IT / kỹ thuật', desc: 'Giữ thuật ngữ tiếng Anh dân IT hay dùng (deploy, commit…)',
               prompt: 'Assume a software/IT context. Keep English technical terms that Vietnamese developers normally keep (e.g. deploy, commit, merge) and explain them in Vietnamese.' },
  academic:  { label: 'Học thuật, trang trọng', desc: 'Văn phong chính xác, trang trọng',
               prompt: 'Use formal, precise academic Vietnamese.' },
  custom:    { label: 'Tuỳ chỉnh', desc: 'Chỉ dùng hướng dẫn bạn tự viết bên dưới', prompt: '' }
};

export const DEFAULT_TRANSLATE_TEMPLATE =
`Nghĩa trong ngữ cảnh: <nghĩa đúng với câu đang đọc>
Giải thích: <1–2 câu giải thích dễ hiểu>
Cách dùng: <cụm từ hay đi kèm hoặc lưu ý khi dùng>
Từ gần nghĩa: <2–3 từ tiếng Anh, kèm nghĩa ngắn>`;

/** Mẫu dịch đang dùng: mẫu người dùng tự viết, để trống thì dùng mẫu mặc định */
export function translateTemplate(s) { const t = String((s && s.translateTemplate) || '').trim(); return t || DEFAULT_TRANSLATE_TEMPLATE; }

/** Cách gọi dịch nhanh — nhãn + mô tả hiển thị bằng tiếng Việt */
export const TRANSLATE_TRIGGERS = {
  altdblclick: { label: 'Giữ Alt + nhấp đúp vào từ', desc: 'Mặc định — ít khi bấm nhầm' },
  ctrldouble: { label: 'Nhấn Ctrl 2 lần khi đang bôi đen', desc: 'Không cần chuột' },
  off: { label: 'Tắt', desc: 'Chỉ dùng nút ✨, chuột phải hoặc phím tắt' }
};

export function normSettings(s) {
  s = s || {};
  const out = { ...DEFAULT_SETTINGS, ...s, modes: { ...DEFAULT_MODES, ...(s.modes || {}) } };
  if (!TRANSLATE_STYLES[out.translateStyle]) out.translateStyle = 'natural';
  if (!TRANSLATE_TRIGGERS[out.translateTrigger]) out.translateTrigger = 'altdblclick';
  if (out.quickSource !== 'ai') out.quickSource = 'mt';
  if (out.dubSource === 'deepgram') out.dubSource = 'listen'; // tới v2.21
  if (out.dubSource !== 'auto' && out.dubSource !== 'listen') out.dubSource = 'youtube';
  if (out.dubEar !== 'server') out.dubEar = 'deepgram';
  if (out.dubVoice !== 'edge-male' && out.dubVoice !== 'tts') out.dubVoice = 'edge-female';
  if (out.dubVoice !== 'tts') out.dubEdgeVoice = out.dubVoice;
  else if (out.dubEdgeVoice !== 'edge-male') out.dubEdgeVoice = 'edge-female';
  const num = (v, lo, hi, def) => (v !== '' && v != null && Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : def);
  out.dubOrigVolume = num(out.dubOrigVolume, 0, 50, 15);
  out.dubRate = Number(out.dubRate) ? num(out.dubRate, 0.5, 2, 0) : 0;
  out.dubMaxRate = num(out.dubMaxRate, 1, 2, 1.4);
  out.dubCapEn = out.dubCapEn !== false;
  out.dubCapVi = out.dubCapVi === true;
  delete out.dubCapLang; // tới v2.17: 'both' | 'en'
  out.dubCapSize = num(out.dubCapSize, 50, 300, 100);
  if (out.dubCapAlign !== 'left' && out.dubCapAlign !== 'right') out.dubCapAlign = 'center';
  out.dubCapFont = String(out.dubCapFont || '').replace(/["'\\;{}<>\u0000-\u001f]/g, '').trim().slice(0, 80); // đi thẳng vào CSS
  return out;
}

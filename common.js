/* Vocab Lock – hàm dùng chung cho popup, trang quản lý, content script và service worker */
var VL = (() => {
  const DEFAULT_MODES = {
    meaning: true,   // EN -> nghĩa tiếng Việt (miễn phí)
    reverse: false,  // nghĩa tiếng Việt -> EN (miễn phí)
    choice: false,   // trắc nghiệm 4 đáp án (miễn phí, cần >= 4 từ)
    cloze: false,    // điền từ vào câu (dùng câu ví dụ đã lưu, hoặc AI tạo câu mới)
    speak: false     // đọc to từ, Deepgram nhận diện (cần Deepgram + micro)
  };

  const DEFAULT_SETTINGS = {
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

  /** Nhà cung cấp AI có sẵn — chỉ để điền nhanh, Base URL / model sửa tự do được */
  const LLM_FORMATS = {
    openai: 'OpenAI-compatible (/chat/completions)',
    gemini: 'Google Gemini (generateContent)',
    anthropic: 'Anthropic (/messages)'
  };
  const LLM_PRESETS = {
    gemini: { label: 'Google Gemini', format: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', keyUrl: 'https://aistudio.google.com/apikey', keyHint: 'AIza…' },
    openai: { label: 'OpenAI', format: 'openai', baseUrl: 'https://api.openai.com/v1', keyUrl: 'https://platform.openai.com/api-keys', keyHint: 'sk-…' },
    anthropic: { label: 'Anthropic Claude', format: 'anthropic', baseUrl: 'https://api.anthropic.com/v1', keyUrl: 'https://console.anthropic.com/settings/keys', keyHint: 'sk-ant-…' },
    openrouter: { label: 'OpenRouter', format: 'openai', baseUrl: 'https://openrouter.ai/api/v1', keyUrl: 'https://openrouter.ai/keys', keyHint: 'sk-or-…' },
    groq: { label: 'Groq', format: 'openai', baseUrl: 'https://api.groq.com/openai/v1', keyUrl: 'https://console.groq.com/keys', keyHint: 'gsk_…' },
    deepseek: { label: 'DeepSeek', format: 'openai', baseUrl: 'https://api.deepseek.com/v1', keyUrl: 'https://platform.deepseek.com/api_keys', keyHint: 'sk-…' },
    opencode: { label: 'OpenCode Go', format: 'openai', baseUrl: 'https://opencode.ai/inference/go/openai/v1', keyUrl: 'https://opencode.ai/console', keyHint: 'oc_…', model: 'deepseek-v4.1-flash' },
    ollama: { label: 'Ollama (chạy trên máy)', format: 'openai', baseUrl: 'http://localhost:11434/v1', noKey: true },
    lmstudio: { label: 'LM Studio (chạy trên máy)', format: 'openai', baseUrl: 'http://localhost:1234/v1', noKey: true },
    custom: { label: 'Tuỳ chỉnh (tự nhập URL)', format: 'openai', baseUrl: '' }
  };

  /** Phong cách dịch — prompt gửi cho model (tiếng Anh), nhãn hiển thị bằng tiếng Việt */
  const TRANSLATE_STYLES = {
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

  const DEFAULT_TRANSLATE_TEMPLATE =
`Nghĩa trong ngữ cảnh: <nghĩa đúng với câu đang đọc>
Giải thích: <1–2 câu giải thích dễ hiểu>
Cách dùng: <cụm từ hay đi kèm hoặc lưu ý khi dùng>
Từ gần nghĩa: <2–3 từ tiếng Anh, kèm nghĩa ngắn>`;

  /** Mẫu dịch đang dùng: mẫu người dùng tự viết, để trống thì dùng mẫu mặc định */
  function translateTemplate(s) { const t = String((s && s.translateTemplate) || '').trim(); return t || DEFAULT_TRANSLATE_TEMPLATE; }

  /** Cách gọi dịch nhanh — nhãn + mô tả hiển thị bằng tiếng Việt */
  const TRANSLATE_TRIGGERS = {
    altdblclick: { label: 'Giữ Alt + nhấp đúp vào từ', desc: 'Mặc định — ít khi bấm nhầm' },
    ctrldouble: { label: 'Nhấn Ctrl 2 lần khi đang bôi đen', desc: 'Không cần chuột' },
    off: { label: 'Tắt', desc: 'Chỉ dùng nút ✨, chuột phải hoặc phím tắt' }
  };

  /** Tên hiển thị của nhà cung cấp: tên preset nếu dùng URL mặc định, không thì lấy tên miền */
  function llmName(cfg) {
    if (!cfg || !cfg.baseUrl) return 'AI';
    const p = LLM_PRESETS[cfg.preset];
    if (p && p.baseUrl && p.baseUrl === cfg.baseUrl) return p.label.replace(/\s*\(.*\)$/, '');
    try { return new URL(cfg.baseUrl).hostname.replace(/^(www|api)\./, ''); } catch (e) { return 'AI'; }
  }

  /** 30 giọng dựng sẵn của Gemini TTS (đọc được tiếng Việt); 1 = nam */
  const GEMINI_VOICES = Object.entries({
    Zephyr: 0, Puck: 1, Charon: 1, Kore: 0, Fenrir: 1, Leda: 0, Orus: 1, Aoede: 0, Callirrhoe: 0, Autonoe: 0, Enceladus: 1, Iapetus: 1, Umbriel: 1,
    Algieba: 1, Despina: 0, Erinome: 0, Algenib: 1, Rasalgethi: 1, Laomedeia: 0, Achernar: 0, Alnilam: 1, Schedar: 1, Gacrux: 0, Pulcherrima: 0,
    Achird: 1, Zubenelgenubi: 1, Vindemiatrix: 0, Sadachbia: 1, Sadaltager: 1, Sulafat: 0
  }).map(([id, male]) => ({ id, male: !!male }));

  const MODE_LABELS = {
    meaning: 'Nghĩa của từ',
    reverse: 'Đoán từ',
    choice: 'Trắc nghiệm',
    cloze: 'Điền vào chỗ trống',
    speak: 'Luyện phát âm'
  };

  function normSettings(s) {
    s = s || {};
    const out = { ...DEFAULT_SETTINGS, ...s, modes: { ...DEFAULT_MODES, ...(s.modes || {}) } };
    if (!TRANSLATE_STYLES[out.translateStyle]) out.translateStyle = 'natural';
    if (!TRANSLATE_TRIGGERS[out.translateTrigger]) out.translateTrigger = 'altdblclick';
    if (out.quickSource !== 'ai') out.quickSource = 'mt';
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

  const stripAccents = (s) =>
    String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

  /** Chuẩn hoá để tìm kiếm: chữ thường, bỏ dấu, gộp khoảng trắng */
  function fold(s) {
    return stripAccents(String(s || '').normalize('NFC').toLowerCase()).replace(/\s+/g, ' ').trim();
  }

  /** Chuẩn hoá để chấm đáp án */
  function norm(s, ignoreAccents) {
    let t = String(s || '').normalize('NFC').toLowerCase();
    t = t.replace(/[.,!?;:"'“”‘’…()[\]{}<>~`]/g, ' ');
    if (ignoreAccents) t = stripAccents(t);
    return t.replace(/\s+/g, ' ').trim();
  }

  /** "quả táo, trái táo; (n) táo" -> ["quả táo", "trái táo", "(n) táo"] */
  function meanings(vi) {
    return String(vi || '').split(/[,;\/|\n]+/).map((s) => s.trim()).filter(Boolean);
  }

  /** Đúng nếu khớp 1 trong các nghĩa. Phần trong ngoặc () là tuỳ chọn. */
  function check(answer, vi, ignoreAccents) {
    const a = norm(answer, ignoreAccents);
    if (!a) return false;
    const cands = new Set();
    for (const m of [String(vi || ''), ...meanings(vi)]) {
      cands.add(norm(m, ignoreAccents));
      cands.add(norm(m.replace(/\([^)]*\)/g, ' '), ignoreAccents));
    }
    cands.delete('');
    return cands.has(a);
  }

  /** So khớp từ tiếng Anh (không phân biệt hoa thường, gạch nối, "to " ở đầu động từ) */
  function normEn(s) {
    return String(s || '').toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9' ]+/g, ' ')
      .replace(/\s+/g, ' ').trim().replace(/^to /, '');
  }
  function checkEn(answer, targets) {
    const a = normEn(answer);
    return !!a && targets.some((t) => normEn(t) === a);
  }

  /** Tìm từ trong câu (kể cả dạng chia: s, ed, ing...) -> trả về đúng chữ trong câu */
  function findInSentence(sentence, en) {
    const esc = String(en).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    if (!esc) return null;
    const m = String(sentence || '').match(new RegExp(`\\b(${esc}[a-z]*)\\b`, 'i'));
    return m ? m[1] : null;
  }

  /** "quả táo" -> "q _ _   t _ _" */
  function mask(s) {
    return String(s).trim().split(/\s+/)
      .map((w) => [...w].map((c, i) => (i === 0 ? c : '_')).join(' '))
      .join('   ');
  }

  const clean = (s, max = 300) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max);
  /** Như clean nhưng giữ xuống dòng (dùng cho ghi chú): gộp khoảng trắng trong từng dòng, tối đa 1 dòng trống liên tiếp */
  const cleanText = (s, max = 1000) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').split('\n')
    .map((l) => l.replace(/[ \t\f\v\u00a0]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
  const key = (en) => clean(en).toLowerCase();
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // ipaCustom: phiên âm bạn tự nhập (ưu tiên hơn từ điển); ipaAI: phiên âm AI gợi ý (dự phòng khi từ điển không có)
  const EXTRA_FIELDS = ['pos', 'example', 'exampleVi', 'reading', 'ipaAI', 'ipaCustom', 'context'];

  function newWord(w) {
    const now = Date.now();
    const o = {
      id: uid(), en: clean(w.en, 120), vi: clean(w.vi), note: cleanText(w.note),
      learned: false, correct: 0, wrong: 0, streak: 0, lastAsked: 0,
      createdAt: now, updatedAt: now
    };
    for (const f of EXTRA_FIELDS) o[f] = clean(w[f], f === 'context' ? 400 : 300);
    return o;
  }

  /* ---------- Đọc dữ liệu dạng bảng: dán từ Excel / Google Sheets, cột cách nhau bằng | hoặc Tab, hoặc file CSV ---------- */
  const TABLE_COLS = ['en', 'vi', 'pos', 'ipaCustom', 'reading', 'example', 'exampleVi', 'note'];
  const COL_LABELS = {
    en: 'Từ', vi: 'Nghĩa', pos: 'Loại từ', ipaCustom: 'Phiên âm', reading: 'Cách đọc',
    example: 'Câu ví dụ', exampleVi: 'Dịch câu ví dụ', note: 'Ghi chú'
  };
  const HEADER_ALIASES = {
    en: ['tu', 'tu tieng anh', 'tu vung', 'word', 'en', 'english', 'tieng anh', 'term'],
    vi: ['nghia', 'nghia tieng viet', 'meaning', 'vi', 'tieng viet', 'definition'],
    pos: ['loai tu', 'tu loai', 'pos', 'type', 'part of speech'],
    ipaCustom: ['phien am', 'ipa', 'pronunciation'],
    reading: ['cach doc', 'doc', 'reading'],
    example: ['vi du', 'cau vi du', 'example', 'example sentence'],
    exampleVi: ['dich vi du', 'dich cau vi du', 'example vi', 'translation', 'dich'],
    note: ['ghi chu', 'note', 'notes']
  };

  /** Dòng tiêu đề → vị trí từng cột (cho phép cột theo thứ tự bất kỳ) */
  function headerMap(cells) {
    const map = {};
    cells.forEach((c, i) => {
      const f = fold(c).replace(/[_*:]/g, ' ').replace(/\s+/g, ' ').trim();
      for (const [k, al] of Object.entries(HEADER_ALIASES)) {
        if (al.includes(f) && !(k in map)) { map[k] = i; break; }
      }
    });
    return Object.keys(map).length >= 2 && 'en' in map ? map : null;
  }

  /** Tách bảng có hỗ trợ ô trong ngoặc kép (ô chứa dấu phẩy / xuống dòng), kiểu CSV / Excel */
  function parseDelimited(text, delim) {
    const rows = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"') {
          if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
        } else cell += ch;
        continue;
      }
      if (ch === '"' && cell.trim() === '') { quoted = true; cell = ''; continue; }
      if (ch === delim) { row.push(cell); cell = ''; continue; }
      if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
        continue;
      }
      cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  /**
   * Đọc danh sách từ từ chữ dán vào hoặc file.
   * - Dạng ngắn mỗi dòng: "word - nghĩa" / "word = nghĩa" / "word: nghĩa" / chỉ "word" (để AI điền nghĩa)
   * - Dạng đầy đủ: cột cách nhau bằng | hoặc Tab, theo thứ tự TABLE_COLS hoặc theo dòng tiêu đề
   * - opts.csv: file CSV (cột cách nhau bằng dấu phẩy hoặc chấm phẩy)
   */
  function parseWordTable(text, opts = {}) {
    text = String(text || '').replace(/^﻿/, '');
    const firstLine = (text.split(/\r?\n/).find((l) => l.trim()) || '');
    let delim = null;
    if (/\t/.test(firstLine) || (!opts.csv && /\t/.test(text))) delim = '\t';
    else if (opts.csv) delim = (firstLine.split(';').length > firstLine.split(',').length) ? ';' : ',';
    else if (/\|/.test(text)) delim = '|';
    const rows = delim ? parseDelimited(text, delim) : text.split(/\r?\n/).map((l) => [l]);

    let map = null, start = 0;
    const first = rows.findIndex((r) => r.some((c) => c.trim()));
    if (delim && first >= 0) {
      map = headerMap(rows[first]);
      if (map) start = first + 1;
    }
    const header = !!map;
    if (!map) map = Object.fromEntries(TABLE_COLS.map((k, i) => [k, i]));

    const items = [], errors = [];
    for (let i = start; i < rows.length; i++) {
      const cells = rows[i];
      if (!cells.some((c) => c.trim())) continue;
      let it;
      if (cells.length === 1) {
        const line = cells[0].trim();
        const m = line.match(/^(.+?)\s*(?:=|:|\s[-–—]\s)\s*(.+)$/);
        it = m ? { en: m[1], vi: m[2] } : { en: line };
      } else {
        it = {};
        for (const [k, idx] of Object.entries(map)) {
          const v = String(cells[idx] == null ? '' : cells[idx]).trim().replace(/\\n/g, '\n');
          if (v) it[k] = v;
        }
      }
      it.en = clean(it.en, 120);
      if (!it.en || it.en.length > 80) { errors.push(i + 1); continue; }
      if (it.vi) it.vi = clean(it.vi);
      items.push(it);
    }
    return { items, errors, header };
  }

  /** Ô CSV: bọc ngoặc kép khi cần */
  const csvCell = (v) => {
    v = String(v == null ? '' : v);
    return /[",\n\r;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  };

  async function getAll() {
    const d = await chrome.storage.local.get(['words', 'settings', 'nextQuizAt', 'pendingQuiz', 'aiCaps']);
    return {
      words: Array.isArray(d.words) ? d.words : [],
      settings: normSettings(d.settings),
      nextQuizAt: d.nextQuizAt || 0,
      pendingQuiz: d.pendingQuiz || null,
      caps: { llm: false, llmName: 'AI', deepgram: false, mic: false, ...(d.aiCaps || {}) }
    };
  }

  /** Lấy phiên âm + link audio theo giọng đang chọn từ bản ghi trong pronCache */
  function pronFor(p, accent) {
    if (!p || !p.found) return { ipa: '', audio: '' };
    return accent === 'uk'
      ? { ipa: p.ipaUK || p.ipaUS || '', audio: p.audioUK || p.audioUS || '' }
      : { ipa: p.ipaUS || p.ipaUK || '', audio: p.audioUS || p.audioUK || '' };
  }

  /* ---- IPA -> cách đọc kiểu Việt (gần đúng, theo quy tắc, không cần AI) ---- */
  const IPA_V = {
    'iː': 'i', 'i': 'i', 'ɪ': 'i', 'e': 'e', 'ɛ': 'e', 'eː': 'e', 'ɛː': 'e', 'æ': 'e', 'ʌ': 'â',
    'ɑː': 'a', 'ɑ': 'a', 'a': 'a', 'aː': 'a', 'ɒ': 'o', 'ɔː': 'o', 'ɔ': 'o', 'o': 'ô', 'oː': 'ô',
    'ʊ': 'u', 'uː': 'u', 'u': 'u', 'ə': 'ơ', 'ɜː': 'ơ', 'ɜ': 'ơ',
    'eɪ': 'ây', 'aɪ': 'ai', 'ɑɪ': 'ai', 'ɔɪ': 'oi', 'aʊ': 'ao', 'oʊ': 'âu', 'əʊ': 'âu',
    'ɪə': 'ia', 'iə': 'ia', 'eə': 'e', 'ɛə': 'e', 'ʊə': 'ua'
  };
  const IPA_C = {
    p: 'p', b: 'b', t: 't', d: 'đ', k: 'c', g: 'g', f: 'ph', v: 'v', 'θ': 'th', 'ð': 'đ', s: 'x', z: 'd',
    'ʃ': 's', 'ʒ': 'gi', h: 'h', 'tʃ': 'ch', 'dʒ': 'gi', m: 'm', n: 'n', 'ŋ': 'ng', l: 'l', r: 'r', j: 'd', w: 'u'
  };
  // phụ âm không đứng cuối được trong tiếng Việt -> tách thành âm phụ
  const IPA_PIECE = {
    p: 'pơ', b: 'bơ', t: 'tơ', d: 'đơ', k: 'cơ', g: 'gơ', f: 'phơ', v: 'vơ', 'θ': 'thơ', 'ð': 'đơ', s: 'x', z: 'dơ',
    'ʃ': 'sơ', 'ʒ': 'giơ', 'tʃ': 'chơ', 'dʒ': 'giơ', m: 'mơ', n: 'nơ', 'ŋ': 'ngơ', l: 'lơ'
  };
  const IPA_TOKENS = [...Object.keys(IPA_V), ...Object.keys(IPA_C)].sort((a, b) => b.length - a.length);
  const IPA_L = { i: 'iu', 'ê': 'êu', e: 'eo', a: 'ao', 'â': 'âu', 'ơ': 'ồ', u: 'u' };

  const viTone = (v, mark) => (v[0].normalize('NFD') + mark).normalize('NFC') + v.slice(1);

  function ipaSyllable({ onset, nuc, coda, primary }) {
    const pre = [], post = [];
    let on = onset.slice();
    let glideU = false;
    if (on.length >= 2 && on[on.length - 1] === 'j' && /^u/.test(IPA_V[nuc] || '')) { on.pop(); glideU = true; }
    const last2 = on.slice(-2).join(' ');
    if (last2 === 't r') on.splice(-2, 2, 'tr');
    else if (last2 === 'k w' || last2 === 'g w') on.splice(-2, 2, last2[0] + 'w');
    while (on.length > 1) { const c = on.shift(); pre.push(c === 's' ? 'x' : (IPA_C[c] || '') + 'ơ'); }
    const c = on[0];
    let v = (glideU ? 'i' : '') + (IPA_V[nuc] || '');
    let fin = '', stop = false;
    let rest = coda.filter((x) => !['r', 'h', 'j', 'w'].includes(x));
    if (rest.length) {
      const c0 = rest[0];
      const front = /[iê]$/.test(v);
      const FIN = { p: 'p', b: 'p', t: 't', d: 't', k: front ? 'ch' : 'c', g: front ? 'ch' : 'c',
        m: 'm', n: 'n', 'ŋ': /[iêe]$/.test(v) ? 'nh' : 'ng' };
      if (FIN[c0]) { fin = FIN[c0]; stop = /^[ptc]/.test(fin); rest = rest.slice(1); }
      else if (c0 === 'l') { rest = rest.slice(1); if (IPA_L[v]) v = IPA_L[v]; else post.push('ồ'); }
      for (const x of rest) if (IPA_PIECE[x]) post.push(IPA_PIECE[x]);
    }
    if (stop) v = viTone(v, primary ? '́' : '̣');
    let head = '';
    if (c === 'tr') head = 'tr';
    else if (c === 'kw' || c === 'gw') {
      head = c === 'kw' ? 'qu' : 'gu';
      v = v.replace(/^i/, 'y').replace(/^í/, 'ý').replace(/^ị/, 'ỵ');
    }
    else if (c === 'w') {
      if (/^[ao]/.test(IPA_V[nuc] || '')) { head = 'o'; if (v[0] !== 'a' && !/^[áạ]/.test(v)) v = (stop ? viTone('a', primary ? '́' : '̣') : 'a') + v.slice(1); }
      else if (/^[eéẹ]/.test(v)) head = 'o';
      else if (/^[iíị]/.test(v)) { head = 'u'; v = v.replace(/^i/, 'y').replace(/^í/, 'ý').replace(/^ị/, 'ỵ'); }
      else head = 'u';
    } else if (c === 'j') head = /^u/.test(IPA_V[nuc] || '') ? 'di' : 'd';
    else if (c) {
      const front = /^[iíịeéẹêếệy]/.test(v);
      head = c === 'k' ? (front ? 'k' : 'c')
        : c === 'g' ? (front ? 'gh' : 'g')
          : c === 'ŋ' ? (front ? 'ngh' : 'ng')
            : (c === 'dʒ' || c === 'ʒ') && /^[iíị]/.test(v) ? 'g'
              : IPA_C[c] || '';
    }
    let main = head + v + fin;
    if (primary) main = main.toUpperCase();
    return [...pre, main, ...post].join('-');
  }

  function ipaWord(w) {
    const toks = [];
    for (let i = 0; i < w.length;) {
      const ch = w[i];
      if (ch === 'ˈ' || ch === "'") { toks.push({ k: 'S1' }); i++; continue; }
      if (ch === 'ˌ') { toks.push({ k: 'S2' }); i++; continue; }
      if (ch === '.') { toks.push({ k: 'B' }); i++; continue; }
      const t = IPA_TOKENS.find((x) => w.startsWith(x, i));
      if (!t) { i++; continue; }
      toks.push({ k: IPA_V[t] !== undefined ? 'V' : 'C', v: t });
      i += t.length;
    }
    const vi = toks.map((t, i) => (t.k === 'V' ? i : -1)).filter((i) => i >= 0);
    if (!vi.length) return '';
    const hasStress = toks.some((t) => t.k === 'S1');
    const syl = vi.map((i) => ({ onset: [], nuc: toks[i].v, coda: [], primary: false }));
    const cons = (arr) => arr.filter((t) => t.k === 'C').map((t) => t.v);
    // trước nguyên âm đầu: toàn bộ là phụ âm đầu
    const first = toks.slice(0, vi[0]);
    syl[0].onset = cons(first);
    syl[0].primary = first.some((t) => t.k === 'S1');
    for (let n = 1; n < vi.length; n++) {
      const seg = toks.slice(vi[n - 1] + 1, vi[n]);
      const m = seg.map((t) => t.k).lastIndexOf('S1') >= 0 ? seg.map((t) => t.k).lastIndexOf('S1')
        : Math.max(seg.map((t) => t.k).lastIndexOf('S2'), seg.map((t) => t.k).lastIndexOf('B'));
      let coda, onset;
      if (m >= 0) { coda = cons(seg.slice(0, m)); onset = cons(seg.slice(m + 1)); syl[n].primary = seg[m].k === 'S1'; }
      else {
        const c = cons(seg);
        const k = c.length >= 2 && /^[kg] w$|^t r$/.test(c.slice(-2).join(' ')) ? 2 : 1;
        onset = c.slice(-k); coda = c.slice(0, -k);
      }
      syl[n - 1].coda = coda;
      syl[n].onset = onset;
    }
    syl[syl.length - 1].coda = cons(toks.slice(vi[vi.length - 1] + 1));
    if (!hasStress && syl.length === 1) syl[0].primary = true;
    return syl.map(ipaSyllable).join('-');
  }

  /** Đổi phiên âm IPA (vd "/ˈaɪsəleɪtɪd/") thành cách đọc kiểu Việt ("AI-xơ-lây-tịt"). Gần đúng. */
  function ipaToVi(ipa) {
    let s = String(ipa || '').split(/[,;]/)[0]
      .replace(/[/[\]]/g, '').replace(/\([^)]*\)/g, '')
      .replace(/ɚ/g, 'ər').replace(/ɝ/g, 'ɜːr').replace(/ɹ/g, 'r').replace(/ɾ/g, 't').replace(/ɡ/g, 'g')
      .replace(/ɫ/g, 'l').replace(/[ɐɵ]/g, 'ə').replace(/ᵻ/g, 'ɪ').replace(/ʉ/g, 'u').replace(/ʍ/g, 'w')
      .replace(/ʧ/g, 'tʃ').replace(/ʤ/g, 'dʒ').replace(/:/g, 'ː')
      .replace(/([nlm])̩/g, 'ə$1')
      .replace(/[̀-ͯ]/g, '').replace(/[ʔ‿ˑ]/g, '');
    return s.trim().split(/\s+/).map(ipaWord).filter(Boolean).join(' ').slice(0, 80);
  }

  /** Nút loa: nhấn 1 lần đọc bình thường, nhấn lại trong 3 giây thì đọc chậm */
  function makeSpeaker(sendFn) {
    let last = { en: '', at: 0, slow: false };
    return async (en, btn) => {
      en = clean(en, 120);
      if (!en) return null;
      const now = Date.now();
      const slow = last.en === en && now - last.at < 3000 && !last.slow;
      last = { en, at: now, slow };
      if (btn) {
        btn.classList.add('playing');
        btn.title = slow ? 'Đang đọc chậm…' : 'Nghe phát âm (nhấn lần nữa để nghe chậm)';
      }
      const r = await sendFn({ type: 'speak', en, slow });
      if (btn) setTimeout(() => btn.classList.remove('playing'), 800);
      return r;
    };
  }

  /* ---------- Bộ icon nét mảnh (16–24px), vẽ bằng DOM để không dính Trusted Types ---------- */
  const ICONS = {
    speaker: ['M11 5 6 9H2v6h4l5 4V5z', 'M15.5 8.5a5 5 0 0 1 0 7', 'M19 5a10 10 0 0 1 0 14'],
    mic: ['M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z', 'M19 10v2a7 7 0 0 1-14 0v-2', 'M12 19v3'],
    stop: ['M7 7h10v10H7z'],
    sparkles: ['M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z', 'M19 3v4', 'M21 5h-4', 'M5 17v4', 'M7 19H3'],
    check: ['M20 6 9 17l-5-5'],
    close: ['M18 6 6 18', 'M6 6l12 12'],
    info: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 16v-4', 'M12 8h.01'],
    error: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 8v4', 'M12 16h.01'],
    success: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'm9 12 2 2 4-4'],
    lock: ['M5 11h14v10H5z', 'M8 11V7a4 4 0 0 1 8 0v4'],
    edit: ['M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z'],
    trash: ['M3 6h18', 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6', 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'],
    undo: ['M3 7v6h6', 'M21 17a9 9 0 0 0-15-6.7L3 13'],
    search: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'm21 21-4.3-4.3'],
    download: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
    upload: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M17 8l-5-5-5 5', 'M12 3v12'],
    sliders: ['M4 21v-7', 'M4 10V3', 'M12 21v-9', 'M12 8V3', 'M20 21v-5', 'M20 12V3', 'M1 14h6', 'M9 8h6', 'M17 16h6'],
    book: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20', 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z'],
    key: ['M15.5 7.5 19 4', 'M21 2l-2 2', 'm18 5 3 3', 'M11.4 11.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8zM11.4 11.6 15.5 7.5'],
    plus: ['M12 5v14', 'M5 12h14'],
    sync: ['M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16', 'M3 21v-5h5', 'M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8', 'M21 3v5h-5'],
    eye: ['M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'],
    play: ['M7 4l13 8-13 8z'],
    clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 6v6l4 2'],
    pause: ['M8 5v14', 'M16 5v14'],
    chevron: ['m6 9 6 6 6-6']
  };

  function icon(name, size = 16) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    const attrs = {
      viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor',
      'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'ic'
    };
    for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, v);
    for (const d of ICONS[name] || []) {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    }
    return svg;
  }
  const speakerIcon = (size) => icon('speaker', size);

  /** Giọng tiếng Việt của trình duyệt theo cài đặt thuyết minh; null nếu trình duyệt không có (vd Chrome) */
  function viVoice(pref, wait = 3000) {
    const pick = () => {
      const list = speechSynthesis.getVoices().filter((v) => /^vi\b/i.test(v.lang || ''));
      const want = pref === 'edge-male' ? /nam\s*minh/i : /ho[aà]i\s*my/i;
      return list.find((v) => want.test(v.name)) || list[0] || null;
    };
    return new Promise((resolve) => {
      const t0 = Date.now();
      const step = () => {
        const v = pick();
        if (v || Date.now() - t0 > wait) return resolve(v);
        setTimeout(step, 150);
      };
      step();
    });
  }

  return {
    DEFAULT_SETTINGS, DEFAULT_MODES, MODE_LABELS, EXTRA_FIELDS, LLM_FORMATS, LLM_PRESETS, GEMINI_VOICES, llmName, normSettings,
    TRANSLATE_STYLES, DEFAULT_TRANSLATE_TEMPLATE, translateTemplate, TRANSLATE_TRIGGERS,
    fold, norm, meanings, check, normEn, checkEn, findInSentence, mask, clean, cleanText, key, uid, newWord, getAll,
    pronFor, ipaToVi, makeSpeaker, viVoice, icon, speakerIcon, TABLE_COLS, COL_LABELS, parseWordTable, csvCell
  };
})();

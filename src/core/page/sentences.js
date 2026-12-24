/* Chữ trên trang: nhận ra tiếng Việt, tách câu, gom lô */

// Ký tự đặc trưng tiếng Việt (không đếm é è à ç ü của tiếng Pháp/Đức)
const VN_RE =
  /[ăâđêôơưĂÂĐÊÔƠƯạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼẾỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴỶỸ]/g;

const ABBR = [
  'e.g.', 'i.e.', 'etc.', 'vs.', 'Mr.', 'Mrs.', 'Ms.', 'Dr.', 'St.', 'No.',
  'U.S.', 'U.K.', 'Inc.', 'Ltd.', 'Jr.', 'Sr.', 'Fig.', 'approx.'
];

/** Chuẩn hoá khoảng trắng */
export function normText(s) {
  return String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
}

export function countLetters(text) {
  const m = String(text || '').match(/\p{L}/gu);
  return m ? m.length : 0;
}

export function isVietnamese(text) {
  const s = String(text || '');
  const letters = countLetters(s);
  if (!letters) return false;
  const vn = (s.match(VN_RE) || []).length;
  return vn / letters >= 0.08;
}

function endsWithAbbr(seg) {
  const t = String(seg || '').trim();
  return ABBR.some((a) => t.endsWith(a));
}

/** Cắt câu quá 600 ký tự tại '; ' hoặc ', ' gần mốc 600 nhất */
function cutLong(s) {
  const out = [];
  let rest = s;
  const LIMIT = 598; // chừa chỗ cho dấu phân cách để mảnh ≤ 600
  while (rest.length > 600) {
    let cut = Math.max(rest.lastIndexOf('; ', LIMIT), rest.lastIndexOf(', ', LIMIT));
    let delim = 2;
    if (cut < 1) {
      cut = rest.lastIndexOf(' ', LIMIT);
      delim = 1;
    }
    if (cut < 1) {
      cut = 600;
      delim = 0;
    }
    const piece = rest.slice(0, cut + delim).trim();
    if (piece) out.push(piece);
    rest = rest.slice(cut + delim).trim();
  }
  if (rest) out.push(rest);
  return out;
}

export function splitSentences(text) {
  const s = normText(text || '');
  if (!s) return [];

  let segs;
  try {
    const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
    segs = [...segmenter.segment(s)].map((x) => x.segment);
  } catch (e) {
    segs = s.match(/[^.!?]+[.!?]*/g) || [s];
  }

  // Gộp đoạn kết thúc bằng viết tắt với đoạn sau
  const merged = [];
  for (let i = 0; i < segs.length; i++) {
    let cur = segs[i];
    while (i < segs.length - 1 && endsWithAbbr(cur)) {
      cur = cur.trim() + ' ' + segs[i + 1].trim();
      i++;
    }
    merged.push(cur.trim());
  }

  const out = [];
  for (const m of merged) {
    if (!m) continue;
    for (const piece of cutLong(m)) if (piece) out.push(piece);
  }
  return out;
}

/** Gom câu thành lô: tối đa maxItems câu và maxChars ký tự */
export function chunk(items, maxItems = 15, maxChars = 2500) {
  const list = Array.isArray(items) ? items : [];
  const out = [];
  let batch = [];
  let chars = 0;
  for (const it of list) {
    const len = it && typeof it.en === 'string' ? it.en.length : 0;
    if (batch.length && (batch.length >= maxItems || chars + len > maxChars)) {
      out.push(batch);
      batch = [];
      chars = 0;
    }
    batch.push(it);
    chars += len;
    if (batch.length >= maxItems) {
      out.push(batch);
      batch = [];
      chars = 0;
    }
  }
  if (batch.length) out.push(batch);
  return out;
}

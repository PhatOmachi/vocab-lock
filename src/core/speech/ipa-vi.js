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
  const on = onset.slice();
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
export function ipaToVi(ipa) {
  const s = String(ipa || '').split(/[,;]/)[0]
    .replace(/[/[\]]/g, '').replace(/\([^)]*\)/g, '')
    .replace(/ɚ/g, 'ər').replace(/ɝ/g, 'ɜːr').replace(/ɹ/g, 'r').replace(/ɾ/g, 't').replace(/ɡ/g, 'g')
    .replace(/ɫ/g, 'l').replace(/[ɐɵ]/g, 'ə').replace(/ᵻ/g, 'ɪ').replace(/ʉ/g, 'u').replace(/ʍ/g, 'w')
    .replace(/ʧ/g, 'tʃ').replace(/ʤ/g, 'dʒ').replace(/:/g, 'ː')
    .replace(/([nlm])̩/g, 'ə$1')
    .replace(/[̀-ͯ]/g, '').replace(/[ʔ‿ˑ]/g, '');
  return s.trim().split(/\s+/).map(ipaWord).filter(Boolean).join(' ').slice(0, 80);
}

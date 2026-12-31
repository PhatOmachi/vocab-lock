/* Đọc câu trả lời của model: JSON thường, SSE, và JSON lẫn trong chữ */

import { AppError } from '../net/http.js';

/** Đoạn đầu phản hồi (đã làm gọn) để hiện trong thông báo lỗi */
const snippet = (text) => String(text || '').replace(/\s+/g, ' ').trim().slice(0, 120);

export function parseResp(text) {
  const t = String(text || '').replace(/^﻿/, '').trim();
  try {
    return JSON.parse(t);
  } catch (e) {
    throw new AppError('parse', t
      ? `Máy chủ AI trả về dữ liệu không đọc được. Phản hồi bắt đầu bằng: “${snippet(t)}”`
      : 'Máy chủ AI trả về phản hồi rỗng.');
  }
}

const isSSE = (t) => !/^\s*[{[]/.test(t) && /^(data|event):/m.test(String(t || '').slice(0, 2000));

/** Lấy chữ từ 1 object phản hồi, chấp nhận nhiều kiểu (OpenAI, OpenAI stream, Responses API, Anthropic, Gemini) */
function textFromObj(j) {
  if (!j || typeof j !== 'object') return '';
  const parts = (arr) => (Array.isArray(arr) ? arr.map((p) => (typeof p === 'string' ? p : p.text || '')).join('') : '');
  const ch = (j.choices || [])[0];
  if (ch) {
    const m = ch.message || ch.delta || {};
    if (typeof m.content === 'string') return m.content;
    if (Array.isArray(m.content)) return parts(m.content);
    if (typeof ch.text === 'string') return ch.text;
    return '';
  }
  if (Array.isArray(j.content)) return parts(j.content.filter((b) => !b.type || b.type === 'text'));      // Anthropic
  if (j.delta && typeof j.delta.text === 'string') return j.delta.text;                                    // Anthropic stream
  if (Array.isArray(j.candidates)) return parts(((j.candidates[0] || {}).content || {}).parts);           // Gemini
  if (typeof j.output_text === 'string') return j.output_text;                                             // Responses API
  if (j.message && typeof j.message.content === 'string') return j.message.content;                        // Ollama /api/chat
  if (typeof j.response === 'string') return j.response;                                                   // Ollama /api/generate
  return '';
}

/** Đọc phản hồi model: JSON thường hoặc stream SSE (data: {...}) */
export function extractText(text) {
  const t = String(text || '').replace(/^﻿/, '').trim();
  if (isSSE(t)) {
    let out = '';
    for (const line of t.split(/\r?\n/)) {
      const m = line.match(/^data:\s?(.*)$/);
      if (!m || !m[1] || m[1].trim() === '[DONE]') continue;
      try { out += textFromObj(JSON.parse(m[1])); } catch (e) { /* bỏ dòng hỏng */ }
    }
    if (out) return out;
    throw new AppError('parse', `Không đọc được phản hồi dạng stream từ máy chủ AI: “${snippet(t)}”`);
  }
  const j = parseResp(t);
  if (j && j.error) {
    const msg = typeof j.error === 'string' ? j.error : j.error.message || JSON.stringify(j.error);
    throw new AppError('http', `Máy chủ AI báo lỗi: ${String(msg).slice(0, 160)}`);
  }
  const out = textFromObj(j);
  if (!out) throw new AppError('parse', `Máy chủ AI không trả về nội dung. Phản hồi: “${snippet(t)}”`);
  return out;
}

/** Đọc SSE từ res.body, ghép text, gọi onDelta(acc) mỗi khi có thêm chữ */
export async function consumeSSE(res, onDelta) {
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '', acc = '';
  const feed = (line) => {
    const m = line.match(/^data:\s?(.*)$/);
    if (!m) return;
    const data = m[1];
    if (!data || data.trim() === '[DONE]') return;
    try {
      const d = textFromObj(JSON.parse(data));
      if (d) { acc += d; onDelta(acc); }
    } catch (e) { /* bỏ dòng hỏng */ }
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      feed(buf.slice(0, nl).replace(/\r$/, ''));
      buf = buf.slice(nl + 1);
    }
  }
  buf += dec.decode();
  if (buf) feed(buf.replace(/\r$/, ''));
  return acc;
}

/** Model hay xuống dòng thô ngay trong chuỗi JSON (sai chuẩn nên JSON.parse từ chối): đổi thành \\n, \\t */
const escapeBreaks = (s) => s.replace(/"(?:[^"\\]|\\[\s\S])*"/g,
  (str) => str.replace(/\r\n?/g, '\n').replace(/\n/g, '\\n').replace(/\t/g, '\\t'));

/** JSON trong câu trả lời, kể cả khi model bọc ``` hoặc viết thêm chữ xung quanh */
export function parseJsonLoose(s) {
  s = String(s || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
    .replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try { return JSON.parse(s); } catch (e) { /* thử cắt phần JSON */ }
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a >= 0 && b > a) {
    const body = s.slice(a, b + 1);
    for (const fix of [String, escapeBreaks]) try { return JSON.parse(fix(body)); } catch (e) { /* thử cách sau */ }
  }
  throw new AppError('parse', 'Model trả lời không đúng định dạng JSON — thử model khác.');
}

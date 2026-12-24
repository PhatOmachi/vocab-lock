/* Các định dạng API đang hỗ trợ. Thêm định dạng mới: viết một file cùng hình dạng rồi thêm vào đây. */

import { anthropic } from './anthropic.js';
import { gemini } from './gemini.js';
import { openai } from './openai.js';

/**
 * @typedef {object} AiFormat
 * @property {string} label
 * @property {(c) => object} authHeaders
 * @property {string} modelsPath
 * @property {(data) => {id: string, label: string}[]} parseModels
 * @property {(models) => string} [defaultModel]
 * @property {(c) => object} noThink            tham số tắt / giảm suy nghĩ, {} nếu không có
 * @property {(c, stream: boolean) => string} path
 * @property {(req) => object} body
 * @property {{stream, think, params}} rejects  phản hồi { res, text } có phải do máy chủ không nhận kiểu gửi đó không
 */
export const FORMATS = { openai, gemini, anthropic };

export const formatOf = (c) => FORMATS[c.format] || FORMATS.openai;
export const LLM_FORMATS = Object.fromEntries(Object.entries(FORMATS).map(([id, f]) => [id, f.label]));

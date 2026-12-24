import { AppError } from '../net/http.js';
import { llmReady } from './config.js';
import { parseJsonLoose } from './response.js';

/** Hỏi AI chính của người dùng, nhận về object JSON */
export function createAssistant({ ai, secrets }) {
  return async function ask(prompt, { timeout = 20000, ...opts } = {}) {
    const { llm } = await secrets.get();
    if (!llmReady(llm)) throw new AppError('no-key', 'Chưa cấu hình mô hình AI.');
    return parseJsonLoose(await ai.complete(llm, prompt, timeout, opts));
  };
}

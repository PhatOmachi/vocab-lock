/* Máy chủ nghe tiếng Anh của người dùng (chuẩn /audio/transcriptions của OpenAI, vd Parakeet, Whisper tự chạy) */

import { llmName, sttReady } from '../ai/config.js';
import { httpErr } from '../ai/errors.js';
import { formatOf } from '../ai/formats/index.js';
import { AppError } from '../net/http.js';
import { b64ToBytes } from '../util/bytes.js';
import { readWords } from './stt-words.js';

const TIMEOUT = 60000; // máy chỉ có CPU nghe một khúc 30 giây có khi mất hàng chục giây

export function createSttServer({ http, secrets }) {
  /** wav: base64 16 kHz một kênh. Trả { words: [{ t, s (ms) }], exact } */
  async function hear(c, wav) {
    if (typeof wav !== 'string' || !wav || wav.length > 6e6) throw new AppError('http', 'Khúc tiếng không hợp lệ.');
    const body = new FormData();
    body.append('file', new Blob([b64ToBytes(wav)], { type: 'audio/wav' }), 'audio.wav');
    for (const [k, v] of [['model', c.model], ['language', 'en'], ['response_format', 'verbose_json'],
      ['timestamp_granularities[]', 'word'], ['timestamp_granularities[]', 'segment']]) body.append(k, v);
    let res;
    try {
      res = await http(c.baseUrl + '/audio/transcriptions', { method: 'POST', headers: formatOf(c).authHeaders(c), body }, TIMEOUT);
    } catch (e) {
      throw e instanceof AppError ? new AppError(e.code, `${llmName(c)}: phản hồi quá lâu.`) : new AppError('network', `Không kết nối được tới ${llmName(c)}.`);
    }
    const text = await res.text();
    if (!res.ok) throw httpErr(c, res.status, text);
    let j = null;
    try { j = JSON.parse(text); } catch (e) { /* báo ở dưới */ }
    if (!j || typeof j !== 'object') throw new AppError('config', `${llmName(c)} không trả về lời nghe được, kiểm tra lại Base URL.`);
    const heard = readWords(j);
    if (!heard) throw new AppError('config', `${llmName(c)} không trả về mốc thời gian của lời (verbose_json) nên không khớp được với hình.`);
    return heard;
  }

  return {
    hear,
    /** Cùng dạng kết quả với deepgram.listen(). Máy chủ luôn được dặn là tiếng Anh nên không dò ngôn ngữ */
    async listen({ wav }) {
      const c = (await secrets.get()).stt;
      if (!sttReady(c)) throw new AppError('config', 'Chưa cấu hình máy chủ nghe.');
      return { ok: true, words: (await hear(c, wav)).words, lang: 'en', sure: 1 };
    }
  };
}

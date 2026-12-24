/* Đọc từ và câu tiếng Anh: ưu tiên bản thu của người thật, rồi Deepgram, cuối cùng là giọng của máy */

import { cacheSet } from '../util/cache.js';
import { clean } from '../util/text.js';
import { pronFor } from './pronunciation.js';

/**
 * player.play(url, rate) -> đã phát được chưa
 * voice.speak(text, { lang, rate }) -> đã đọc được chưa
 */
export function createSpeaker({ settings, pronunciation, deepgram, player, voice }) {
  const sentences = new Map(); // giọng | câu -> data URL
  const byMachine = (text, accent, slow) => voice.speak(text, { lang: accent === 'uk' ? 'en-GB' : 'en-US', rate: slow ? 0.6 : 0.95 }).catch(() => false);

  return {
    async word(rawText, slow) {
      const en = clean(rawText, 120);
      if (!en) return { ok: false };
      const { accent } = await settings.get();
      const { audio } = pronFor(await pronunciation.lookup(en), accent);
      if (audio && (await player.play(audio, slow ? 0.7 : 1))) return { ok: true, via: 'audio', slow: !!slow };
      const ok = await byMachine(en, accent, slow);
      return { ok, via: ok ? 'tts' : 'none', slow: !!slow };
    },

    /** Không bao giờ ném lỗi: không có key hoặc Deepgram lỗi thì dùng giọng của máy */
    async sentence(rawText, slow) {
      const en = clean(rawText, 600);
      if (!en) return { ok: false, via: 'tts' };
      const s = await settings.get();
      const name = clean(s.deepgramVoice, 80) || 'aura-2-thalia-en';
      const ck = `${name}|${en}`;
      try {
        const url = sentences.get(ck) || (await deepgram.say(en, name));
        cacheSet(sentences, ck, url, 30);
        if (await player.play(url, slow ? 0.75 : 1)) return { ok: true, via: 'deepgram' };
      } catch (e) { /* không có key, Deepgram từ chối, mất mạng */ }
      return { ok: await byMachine(en, s.accent, slow), via: 'tts' };
    }
  };
}

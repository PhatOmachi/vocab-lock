/* AI hỗ trợ việc học từ: điền nghĩa, chấm đáp án, tạo câu điền từ, giải thích sâu */

import { clean, quote, strArr } from '../util/text.js';
import { normAnswer } from '../words/grading.js';
import { stylePrompt } from './style.js';

const fillPrompt = ({ en, context, style }) =>
`You are an English–Vietnamese learner's dictionary.
Word or phrase: ${quote(en)}
Sentence where the learner saw it (may be empty): ${quote(context)}
${style ? `Translation style: ${style}\n` : ''}Return ONLY a JSON object:
{"vi": "...", "pos": "...", "ipa": "...", "reading": "...", "example": "...", "example_vi": "..."}
Rules:
- vi: 1 to 3 short Vietnamese meanings separated by ", ". Put the meaning used in the sentence first. No explanations.
- pos: part of speech in English abbreviation: n, v, adj, adv, prep, conj, pron, phr, idiom.
- ipa: General American IPA between slashes.
- reading: approximate pronunciation written with Vietnamese syllables joined by "-", stressed syllable in UPPERCASE. Example: ubiquitous -> "diu-BÍCH-quơ-tợt".
- example: one short, natural English sentence using it (do not copy the given sentence).
- example_vi: Vietnamese translation of example.`;

const gradePrompt = ({ w, answer }) =>
`A Vietnamese learner was asked for the Vietnamese meaning of the English ${w.pos ? `${w.pos} ` : ''}${quote(w.en)}.
Saved meaning(s): ${quote(w.vi)}.
Learner's answer: ${quote(answer)}.
Decide if the answer expresses the same meaning. Synonyms, paraphrases, small typos and missing Vietnamese diacritics are OK. A different meaning, the opposite, or something too vague is NOT OK.
Return ONLY JSON: {"correct": true or false, "reason": "..."}
"reason" is ONE short Vietnamese sentence. If incorrect, the reason must NOT reveal the correct meaning.`;

const clozePrompt = (w) =>
`Write one natural English sentence (8 to 16 words) that uses ${quote(w.en)} with the meaning ${quote(w.vi)}.
Return ONLY JSON: {"sentence": "...", "answer": "...", "vi": "..."}
"answer" is the exact form of the word/phrase as it appears in the sentence; "vi" is the Vietnamese translation of the sentence.`;

const explainPrompt = ({ en, vi, context, style }) =>
`You help a Vietnamese learner of English understand a word or phrase in depth.
Word or phrase: ${quote(en)}
Saved Vietnamese meaning (may be empty): ${quote(vi)}
Context where the learner saw it (may be empty): ${quote(context)}
${style ? `Translation style: ${style}\n` : ''}Return ONLY a JSON object:
{"nuance": "...", "collocations": ["..."], "synonyms": ["..."], "mistakes": "...", "examples": [{"en": "...", "vi": "..."}]}
Rules:
- nuance: 1 to 3 Vietnamese sentences about the meaning, nuance and register.
- collocations: up to 4 common English collocations, each written "phrase – Vietnamese meaning".
- synonyms: up to 4 items, each written "word – short Vietnamese meaning". You may include antonyms marked "(trái nghĩa)".
- mistakes: ONE Vietnamese sentence about a common mistake Vietnamese learners make (or "").
- examples: up to 2 objects; "en" is an English sentence, "vi" is its Vietnamese translation.`;

export function createLearner({ ask, settings }) {
  const grades = new Map();

  return {
    /** Nghĩa, loại từ, phiên âm, ví dụ cho một từ */
    async fill(en, context) {
      const s = await settings.get();
      const style = s.translateApplyToFill ? stylePrompt(s) : '';
      const r = await ask(fillPrompt({ en, context, style }), { feature: 'fill' });
      return {
        vi: clean(r.vi), pos: clean(r.pos, 20), ipaAI: clean(r.ipa, 80), reading: clean(r.reading, 80),
        example: clean(r.example), exampleVi: clean(r.example_vi)
      };
    },

    /** Câu trả lời khác chữ nhưng có cùng nghĩa không */
    async grade(w, answer) {
      const ck = w.id + '|' + normAnswer(answer, false) + '|' + w.vi;
      if (grades.has(ck)) return grades.get(ck);
      const r = await ask(gradePrompt({ w, answer }), { timeout: 15000, feature: 'grade' });
      const out = { correct: r.correct === true || r.correct === 'true', reason: clean(r.reason, 200) };
      grades.set(ck, out);
      return out;
    },

    /** Câu ví dụ mới để điền từ; null nếu AI viết câu không chứa từ */
    async cloze(w) {
      const r = await ask(clozePrompt(w), { timeout: 15000, feature: 'cloze' });
      const sentence = clean(r.sentence), answer = clean(r.answer, 120);
      if (!sentence || !answer || !sentence.toLowerCase().includes(answer.toLowerCase())) return null;
      return { sentence, answer, vi: clean(r.vi), ai: true };
    },

    /** Giải thích sâu một từ/cụm từ (sắc thái, cụm từ, từ gần nghĩa, lỗi hay gặp, ví dụ) */
    async explain(en, vi, context) {
      const style = stylePrompt(await settings.get());
      const r = await ask(explainPrompt({ en, vi, context, style }), { timeout: 25000, feature: 'explain' });
      return {
        nuance: clean(r.nuance, 600),
        collocations: strArr(r.collocations, 4, 160),
        synonyms: strArr(r.synonyms, 4, 160),
        mistakes: clean(r.mistakes, 300),
        examples: (Array.isArray(r.examples) ? r.examples : []).slice(0, 2)
          .map((e) => ({ en: clean(e && e.en, 300), vi: clean(e && e.vi, 300) }))
          .filter((e) => e.en)
      };
    }
  };
}

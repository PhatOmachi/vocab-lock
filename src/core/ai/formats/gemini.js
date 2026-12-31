/* Google Gemini (generateContent) */

// Lỗi 400 vì sai API key thì gửi lại kiểu khác cũng vô ích
const badKey = (r) => /api[ _-]?key/i.test(r.text);
const invalid = (r) => r.res.status === 400 && !badKey(r);

export const gemini = {
  label: 'Google Gemini (generateContent)',
  authHeaders: (c) => (c.apiKey ? { 'x-goog-api-key': c.apiKey } : {}),
  modelsPath: '/models?pageSize=200',
  parseModels: (data) => (data.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .filter((m) => !/embed|tts|image|live|audio|robotics|aqa|vision/i.test(m.name))
    .map((m) => ({ id: m.name.replace(/^models\//, ''), label: m.displayName || m.name })),
  defaultModel: pickDefaultModel,
  noThink(c) {
    const model = c.model || '';
    if (/gemini-3/i.test(model)) return { thinkingConfig: { thinkingLevel: 'low' } };
    return { thinkingConfig: { thinkingBudget: /pro/i.test(model) ? 128 : 0 } }; // 2.5 Pro không cho tắt hẳn
  },
  path: (c, stream) => `/models/${encodeURIComponent(c.model)}:${stream ? 'streamGenerateContent?alt=sse' : 'generateContent'}`,
  body({ system, prompt, images, think, minimal, noJson }) {
    const pictures = images.map((im) => ({ inline_data: { mime_type: im.mime, data: im.data } }));
    if (minimal) return { contents: [{ role: 'user', parts: [...pictures, { text: `${system}\n\n${prompt}` }] }] };
    return {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [...pictures, { text: prompt }] }],
      generationConfig: { ...(noJson ? {} : { responseMimeType: 'application/json' }), temperature: 0.3, ...think }
    };
  },
  rejects: { stream: (r) => (r.res.status === 400 || r.res.status === 422) && !badKey(r), think: invalid, params: invalid }
};

/** Chọn model mặc định cho Gemini: bản Flash mới nhất (nhanh, rẻ, đủ khôn cho việc này) */
function pickDefaultModel(models) {
  const ver = (n) => {
    const m = n.match(/(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : 0;
  };
  const score = (m) => {
    const n = m.id.toLowerCase();
    let s = ver(n) * 10;
    if (/flash/.test(n)) s += 5;
    if (/lite/.test(n)) s -= 3;
    if (/preview|exp/.test(n)) s -= 1;
    if (/pro/.test(n)) s -= 4;
    return s;
  };
  const sorted = [...models].sort((a, b) => score(b) - score(a));
  return sorted[0] ? sorted[0].id : '';
}

/* Gửi lời nói vừa thu cho Deepgram nhận dạng. key, model, lang, base: xem deepgram.recognizer() */

export async function transcribe({ fetch, audio, type, key, model, lang, base }) {
  const call = (name) => fetch(`${base}listen?model=${encodeURIComponent(name)}&language=${encodeURIComponent(lang)}&smart_format=true`, {
    method: 'POST', headers: { Authorization: 'Token ' + key, 'Content-Type': type }, body: audio
  });
  let res;
  try {
    res = await call(model);
    if (res.status === 400 && model !== 'nova-2') res = await call('nova-2'); // model hoặc ngôn ngữ chưa hỗ trợ
  } catch (e) {
    return { ok: false, error: 'network' };
  }
  if (res.status === 401 || res.status === 403) return { ok: false, error: 'auth' };
  if (!res.ok) return { ok: false, error: 'http', detail: `${res.status} ${(await res.text()).slice(0, 200)}` };
  const channel = (((await res.json()).results || {}).channels || [])[0] || {};
  const best = (channel.alternatives || [])[0] || {};
  return {
    ok: true,
    transcript: best.transcript || '',
    confidence: best.confidence || 0,
    words: (best.words || []).map((w) => ({ word: w.word, confidence: w.confidence }))
  };
}

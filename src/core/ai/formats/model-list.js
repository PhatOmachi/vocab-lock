/** Danh sách model kiểu OpenAI / Anthropic, bỏ model không dùng để viết chữ */
export function parseModels(data) {
  const arr = Array.isArray(data) ? data : (data.data || data.models || []);
  return arr
    .map((m) => ({ id: m.id || m.name || m.model, label: m.display_name || m.name || m.id }))
    .filter((m) => m.id && !/embed|whisper|tts|dall-e|moderation|transcri|realtime|image|rerank|decision/i.test(m.id));
}

/** Tập "baseUrl|model" nhớ trong phiên trình duyệt, để tiến trình nền khởi động lại không phải thử lại */
function rememberedSet(session, name) {
  const set = new Set();
  let loading = null;
  return {
    load: () => (loading ||= session.get(name).then((d) => { for (const k of d[name] || []) set.add(k); }).catch(() => {})),
    has: (k) => set.has(k),
    add(k) {
      set.add(k);
      session.set({ [name]: [...set] }).catch(() => {});
    },
    clear() {
      set.clear();
      session.remove(name).catch(() => {});
    }
  };
}

/** Những kiểu gửi mà từng model đã từ chối — lần sau bỏ qua luôn */
export function createLimits(session) {
  const noThink = rememberedSet(session, 'noThinkOff');  // không nhận tham số tắt suy nghĩ
  const noStream = rememberedSet(session, 'noStreamOff'); // không trả lời dần được
  const minimal = rememberedSet(session, 'llmMinimal');   // chỉ nhận body tối giản
  const all = [noThink, noStream, minimal];
  return { noThink, noStream, minimal, load: () => Promise.all(all.map((s) => s.load())), clear: () => all.forEach((s) => s.clear()) };
}

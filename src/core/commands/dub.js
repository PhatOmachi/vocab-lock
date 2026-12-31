/* Lệnh thuyết minh YouTube */
export const dubCommands = ({ translateDub, dubStore, listener, tts }) => ({
  aiDubBatch: (m, { signal, onPart } = {}) => translateDub(m, { signal, onRow: onPart && ((t) => onPart({ t })) }),
  dubListen: (m) => listener.listen(m),
  /** by: ai nghe; giao diện gửi lại nguyên giá trị này khi lưu, vì cài đặt có thể đã đổi giữa chừng */
  async dubHeard(m) {
    const by = await listener.id();
    return { ok: true, by, regions: await dubStore.heard(m.videoId, by) };
  },
  dubHeardSave: async (m) => ({ ok: await dubStore.saveHeard(m.videoId, m.regions, m.by, !!m.short) }),
  dubTts: (m) => tts.line(m.text, m.fresh)
});

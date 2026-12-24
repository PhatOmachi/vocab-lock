/* Lệnh thuyết minh YouTube */
export const dubCommands = ({ translateDub, dubStore, deepgram, tts }) => ({
  aiDubBatch: (m, { signal, onPart } = {}) => translateDub(m, { signal, onRow: onPart && ((t) => onPart({ t })) }),
  dubListen: (m) => deepgram.listen(m),
  dubHeard: async (m) => ({ ok: true, regions: await dubStore.heard(m.videoId) }),
  dubHeardSave: async (m) => ({ ok: await dubStore.saveHeard(m.videoId, m.regions) }),
  dubTts: (m) => tts.line(m.text, m.fresh)
});

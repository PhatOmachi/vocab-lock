/* Dữ liệu trang Quản lý đang hiện, và nơi duy nhất trang này ghi cài đặt.
   Mỗi mục của trang là một đối tượng có thể khai báo các hàm sau, được gọi khi phần dữ liệu tương ứng đổi:
   onData (từ, phiên âm, caps) · onSettings (cài đặt) · onConfig (cấu hình AI đang lưu) · onReady (đã nạp xong lần đầu) */

import { normSettings } from '../../core/settings/defaults.js';

const SCHEDULE = ['enabled', 'minMinutes', 'maxMinutes']; // đổi các mục này thì tính lại giờ hỏi
const SAVED_FLAG_MS = 250; // sửa liên tiếp nhiều ô chỉ báo một lần

export function createState({ client, flag }) {
  const sections = [];
  const tell = (event) => { for (const s of sections) if (s[event]) s[event](); };
  let flagTimer = 0;
  let saving = 0; // số lần ghi cài đặt chưa xong

  async function loadData() {
    const [d, { pronCache }] = await Promise.all([client.getState(), client.storage.get('pronCache')]);
    Object.assign(state, { words: d.words, caps: d.caps, pronCache: pronCache || {} });
    return d;
  }

  const state = {
    words: [], pronCache: {},
    settings: normSettings(),
    caps: { llm: false, llmName: 'AI', deepgram: false, mic: false },
    /** Cấu hình AI đang lưu; không chứa key, chỉ có vài ký tự đầu cuối để nhận ra */
    config: { llm: {}, dub: {}, tts: {}, stt: {}, deepgram: {}, ms: {} },

    async start(list) {
      sections.push(...list);
      state.settings = (await loadData()).settings;
      tell('onData');
      tell('onSettings');
      await state.loadConfig();
      tell('onReady');
    },
    async reload() { await loadData(); tell('onData'); },
    async loadConfig() {
      const c = await client.send({ type: 'getAiConfig' });
      if (!c || !c.ok) return;
      state.config = c;
      tell('onConfig');
    },

    /** Đổi vài mục cài đặt; các mục khác giữ nguyên kể cả khi nơi khác vừa sửa */
    async save(patch) {
      const reschedule = SCHEDULE.some((k) => k in patch && patch[k] !== state.settings[k]);
      state.settings = normSettings({ ...state.settings, ...patch }); // bấm liên tiếp thì lần sau tính trên giá trị vừa chọn
      saving++;
      const r = await client.send({ type: 'patchSettings', patch, reschedule });
      saving--;
      if (!r || !r.ok) { flag('error', 'Chưa lưu được', 'Tải lại trang này rồi thử lại.'); return; }
      if (saving) return; // lần ghi sau cùng vẽ lại một thể
      state.settings = r.settings;
      tell('onSettings');
      clearTimeout(flagTimer);
      flagTimer = setTimeout(() => flag('success', 'Đã lưu thay đổi'), SAVED_FLAG_MS);
    }
  };

  client.storage.watch((c) => {
    if (c.words || c.pronCache || c.aiCaps) state.reload();
    if (!c.settings || !c.settings.newValue || saving) return;
    const now = normSettings(c.settings.newValue);
    if (JSON.stringify(now) === JSON.stringify(state.settings)) return;
    state.settings = now;
    tell('onSettings');
  });
  return state;
}

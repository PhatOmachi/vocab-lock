/* Ai nghe tiếng video: Deepgram hay máy chủ của người dùng, theo cài đặt dubEar.
   Bên được chọn hỏng thì báo lỗi, không tự chuyển sang bên kia: Deepgram tính tiền. */
export function createListener({ settings, secrets, deepgram, stt }) {
  const own = async () => (await settings.get()).dubEar === 'server';
  return {
    listen: async (m) => ((await own()) ? stt : deepgram).listen(m),
    /** Tên bên đang nghe, ghi kèm lời đã nghe để đổi bên khác thì nghe lại */
    id: async () => ((await own()) ? `server:${(await secrets.get()).stt.model}` : 'deepgram')
  };
}

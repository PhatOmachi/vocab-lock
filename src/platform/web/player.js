/** Cổng `player` của lõi bằng thẻ audio: mỗi lúc chỉ phát một tiếng */
export function createWebPlayer() {
  let audio = null;
  return {
    async play(url, rate) {
      if (audio) audio.pause();
      audio = new Audio(url);
      audio.preservesPitch = true;
      audio.playbackRate = rate || 1;
      try { await audio.play(); return true; } catch (e) { return false; }
    }
  };
}

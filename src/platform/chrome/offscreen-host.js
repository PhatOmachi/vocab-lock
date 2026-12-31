/* Trang ẩn: phát audio và thu âm micro (service worker không làm được, còn trang web thì có thể bị CSP / quyền chặn) */

const PAGE = 'offscreen.html';
export const OFFSCREEN = 'vl-offscreen';

let creating = null;
async function ensure() {
  if (chrome.runtime.getContexts) {
    const open = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
    if (open.length) return;
  }
  if (!creating) {
    creating = chrome.offscreen.createDocument({
      url: PAGE,
      reasons: ['AUDIO_PLAYBACK', 'USER_MEDIA'],
      justification: 'Phát âm từ vựng và thu âm luyện nói'
    }).catch((e) => {
      if (!/single offscreen|already/i.test(String(e))) throw e;
    }).finally(() => { creating = null; });
  }
  await creating;
}

async function ask(msg) {
  await ensure();
  return chrome.runtime.sendMessage({ target: OFFSCREEN, ...msg });
}

const record = async (msg) => {
  try {
    return (await ask(msg)) || { ok: false, error: 'unknown' };
  } catch (e) {
    return { ok: false, error: 'unknown', detail: String(e) };
  }
};

/** Cổng `player` của lõi */
export const offscreenPlayer = {
  async play(url, rate) {
    try {
      const r = await ask({ type: 'play', url, rate });
      return !!(r && r.ok);
    } catch (e) {
      return false;
    }
  }
};

/** Cổng `recorder` của lõi */
export const offscreenRecorder = {
  start: ({ maxMs }) => record({ type: 'recStart', maxMs }),
  stop: (recognizer) => record({ type: 'recStop', ...recognizer }),
  cancel: async () => { await record({ type: 'recCancel' }); }
};

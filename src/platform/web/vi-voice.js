/** Giọng tiếng Việt của trình duyệt theo cài đặt thuyết minh; null nếu trình duyệt không có (vd Chrome) */
export function viVoice(pref, wait = 3000) {
  const pick = () => {
    const list = speechSynthesis.getVoices().filter((v) => /^vi\b/i.test(v.lang || ''));
    const want = pref === 'edge-male' ? /nam\s*minh/i : /ho[aà]i\s*my/i;
    return list.find((v) => want.test(v.name)) || list[0] || null;
  };
  return new Promise((resolve) => {
    const t0 = Date.now();
    const step = () => {
      const v = pick();
      if (v || Date.now() - t0 > wait) return resolve(v);
      setTimeout(step, 150);
    };
    step();
  });
}

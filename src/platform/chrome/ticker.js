/** Gọi fn đều đặn, kể cả khi service worker đã ngủ */
export function everyHalfMinute(name, fn) {
  const ensure = () => chrome.alarms.get(name, (a) => {
    if (!a) chrome.alarms.create(name, { periodInMinutes: 0.5 });
  });
  chrome.alarms.onAlarm.addListener((a) => { if (a.name === name) fn(); });
  ensure();
  return ensure;
}

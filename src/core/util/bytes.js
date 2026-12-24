/** ArrayBuffer -> base64 theo từng khối để audio dài không tràn stack */
export function bufToB64(buf) {
  const bytes = new Uint8Array(buf);
  let s = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    s += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
  }
  return btoa(s);
}

/** base64 -> Uint8Array */
export const b64ToBytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

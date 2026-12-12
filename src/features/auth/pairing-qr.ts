/** QR içeriğinden (…/eslestir#t=<64 hane>) belirteci çıkarır; başka her şey reddedilir. */
export function parsePairingToken(veri: string): string | null {
  const eslesme = /\/eslestir#t=([a-f0-9]{64})$/.exec(veri.trim());
  return eslesme ? eslesme[1] : null;
}

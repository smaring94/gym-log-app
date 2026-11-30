// crypto.randomUUID only exists on https pages; getRandomValues also works when
// testing over local Wi-Fi (plain http).
export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

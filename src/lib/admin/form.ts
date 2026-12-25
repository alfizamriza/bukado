/* Helper form admin (murni; bisa dites). */

/** Form checkbox → boolean. */
export const formBool = (fd: FormData, name: string) => fd.get(name) === "on" || fd.get(name) === "true";

/** Input datetime-local (WIB) → ISO, atau null bila kosong. */
export function wibLocalToIso(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string" || !value) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(value)) return null;
  const ms = Date.parse(`${value.length === 16 ? `${value}:00` : value}+07:00`);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

/** ISO → nilai input datetime-local dalam WIB. */
export function isoToWibLocal(iso: string | null): string {
  if (!iso) return "";
  return new Date(Date.parse(iso) + 7 * 3600_000).toISOString().slice(0, 16);
}

/** MP3: tag ID3v2 atau frame sync MPEG audio. */
export function looksLikeMp3(head: Uint8Array): boolean {
  if (head.length < 3) return false;
  if (head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33) return true; // "ID3"
  return head[0] === 0xff && (head[1]! & 0xe0) === 0xe0;
}

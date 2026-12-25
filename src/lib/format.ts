const rupiahFormatter = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

/** 15000 → "Rp 15.000" */
export function formatRupiah(value: number): string {
  return rupiahFormatter.format(value).replace(/ /g, " ");
}

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
const dateFormatter = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium" });

/** ISO → "25 Des 2026, 19.30" (WIB). */
export function formatDateTimeWib(iso: string): string {
  return dateTimeFormatter.format(new Date(iso));
}

/** ISO → "25 Des 2026" (WIB). */
export function formatDateWib(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

/** Waktu sekarang (ms) untuk Server Component yang dirender per request. */
export function requestTimeMs(): number {
  return Date.now();
}

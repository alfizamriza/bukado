/*
 * Jenis metode pembayaran yang dipilih pelanggan sebelum membayar (murni).
 * QRIS diproses KiPay; jenis lain lewat form DOKU.
 * Kode channel: https://developers.doku.com/accept-payments/doku-checkout/configuration/supported-payment-methods
 */

export const METHOD_IDS = ["qris", "ewallet", "bank", "lainnya"] as const;
export type MethodId = (typeof METHOD_IDS)[number];

type Method = { label: string; hint: string; channels: Record<string, string> };

export const METHODS: Record<MethodId, Method> = {
  qris: {
    label: "QRIS",
    hint: "Scan dari aplikasi e-wallet atau bank apa pun",
    channels: {}, // bukan channel DOKU
  },
  ewallet: {
    label: "E-wallet",
    hint: "Bayar langsung dari saldo e-wallet",
    channels: {
      EMONEY_DANA: "DANA",
      EMONEY_OVO: "OVO",
      EMONEY_SHOPEE_PAY: "ShopeePay",
      EMONEY_LINKAJA: "LinkAja",
      EMONEY_DOKU: "DOKU Wallet",
    },
  },
  bank: {
    label: "Transfer bank",
    hint: "Transfer ke nomor virtual account",
    channels: {
      VIRTUAL_ACCOUNT_BCA: "BCA",
      VIRTUAL_ACCOUNT_BANK_MANDIRI: "Mandiri",
      VIRTUAL_ACCOUNT_BRI: "BRI",
      VIRTUAL_ACCOUNT_BNI: "BNI",
      VIRTUAL_ACCOUNT_BANK_SYARIAH_MANDIRI: "BSI",
      VIRTUAL_ACCOUNT_BANK_PERMATA: "Permata",
      VIRTUAL_ACCOUNT_BANK_CIMB: "CIMB Niaga",
      VIRTUAL_ACCOUNT_BANK_DANAMON: "Danamon",
      VIRTUAL_ACCOUNT_BTN: "BTN",
      VIRTUAL_ACCOUNT_BNC: "BNC",
      VIRTUAL_ACCOUNT_DOKU: "bank lain",
    },
  },
  lainnya: {
    label: "Kartu & lainnya",
    hint: "Kartu kredit/debit, minimarket, atau paylater",
    channels: {
      CREDIT_CARD: "Kartu kredit/debit",
      ONLINE_TO_OFFLINE_ALFA: "Alfamart",
      ONLINE_TO_OFFLINE_INDOMARET: "Indomaret",
      PEER_TO_PEER_AKULAKU: "Akulaku",
      PEER_TO_PEER_KREDIVO: "Kredivo",
      PEER_TO_PEER_INDODANA: "Indodana",
    },
  },
};

export const isMethodId = (v: unknown): v is MethodId => METHOD_IDS.includes(v as MethodId);

export const channelsOf = (id: MethodId): string[] => Object.keys(METHODS[id].channels);

export type MethodOption = { id: MethodId; label: string; hint: string; available: boolean; recommended?: boolean };

const MAX_NAMES = 5;

/**
 * Pilihan untuk halaman bayar. `active` = channel yang aktif di akun DOKU saat pesanan
 * dibuat; null bila tidak diketahui (semua ditawarkan, DOKU yang menolak bila tidak aktif).
 * E-wallet dan bank selalu terlihat; "lainnya" hanya bila ada yang aktif. QRIS tampil
 * paling atas hanya bila KiPay siap (`kipayQris`).
 */
export function methodOptions(active: readonly string[] | null | undefined, kipayQris: boolean): MethodOption[] {
  const known = active?.length ? new Set(active) : null;
  return METHOD_IDS.flatMap((id): MethodOption[] => {
    const { label, hint, channels } = METHODS[id];
    if (id === "qris") return kipayQris ? [{ id, label, hint, available: true, recommended: true }] : [];
    if (!known) return [{ id, label, hint, available: true }];
    const names = Object.entries(channels).flatMap(([code, name]) => (known.has(code) ? [name] : []));
    if (!names.length) return id === "lainnya" ? [] : [{ id, label, hint: "Belum tersedia", available: false }];
    const shown = names.slice(0, MAX_NAMES).join(", ") + (names.length > MAX_NAMES ? ", dan lainnya" : "");
    return [{ id, label, hint: shown, available: true }];
  });
}

-- =====================================================================
-- Bukado — pelanggan memilih jenis metode (QRIS, e-wallet, transfer bank)
-- sebelum form DOKU dibuka. Aman dijalankan ulang.
-- Sebelum file ini dijalankan, pembayaran tetap berfungsi: semua pilihan
-- ditampilkan dan pilihan pelanggan tidak diingat saat halaman dimuat ulang.
-- =====================================================================

-- Channel DOKU yang aktif saat pesanan dibuat, mis. {QRIS,EMONEY_DANA}.
alter table public.orders add column if not exists payment_channels text[];
-- Jenis metode yang dipilih; snap_redirect_url adalah form untuk jenis ini.
alter table public.orders add column if not exists payment_method text
  check (payment_method in ('qris', 'ewallet', 'bank', 'lainnya'));

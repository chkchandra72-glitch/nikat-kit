# Nikah Kit

Aplikasi perencana pernikahan mandiri (*DIY wedding*) untuk dua calon pengantin langsung dari ponsel dan desktop, berbasis **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **Recharts**, **Supabase**, dan **PWA**.

## Ringkasan Fitur
* **Autentikasi, Lisensi & 2 Perangkat (`L01`–`L08`):** Tanpa registrasi publik, klaim kode lisensi sekali pakai, pembatasan maksimal 2 sesi perangkat aktif secara atomik, isolasi data berbasis Row Level Security (RLS), serta jalur Admin terpisah di `/admin` tanpa akses ke isi planner pelanggan.
* **Hari Ini & Persiapan (`F01`–`F03`, `F22`, `F24`):** Beranda ringkas dengan kartu pengantin yang dapat dikustomisasi warna/motifnya, hitung mundur lokal, checklist otomatis berbasis template H-365 s.d. H-1, daftar dokumen administrasi, serta pusat pengingat dalam aplikasi.
* **Keuangan & Vendor (`F04`–`F08`, `F12`, `F30`):** Anggaran dengan diagram donat Recharts, perbandingan Plan A/B tanpa mengubah DP/kontrak, tabungan tertaut pembayaran, jadwal tagihan vs transaksi aktual, vendor, seserahan, dan laporan ekspor Excel.
* **Tamu, Rundown & Personalisasi (`F09`–`F11`, `F13`, `F15`–`F17`):** Pemisahan jumlah undangan vs pax, impor/ekspor Excel berpratinjau, draf WhatsApp per tamu, rundown anti-bentrok, catatan dengan *optimistic locking*, 3 tema aplikasi, moodboard terkompresi ≤500 KB tanpa metadata EXIF, dan ekspor arsip ZIP lengkap.

## Menjalankan Secara Lokal

1. Pasang dependensi:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env.local` dan isi kredensial proyek Supabase Anda (lihat [SUPABASE_SETUP.md](./SUPABASE_SETUP.md)).
   - Untuk pratinjau UI lokal tanpa proyek Supabase, Anda dapat menyetel `NEXT_PUBLIC_DEMO_MODE=true` pada `.env.local` (jangan pernah aktifkan di produksi).
3. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
4. Buka `http://localhost:3000` (dan `/admin` untuk panel admin saat terhubung ke Supabase).

## Pengujian
```bash
npm run typecheck
npm test
npm run build
```

## Dokumen Rujukan
* [PRD.md](./PRD.md) — Dokumen kebutuhan produk dan aturan bisnis.
* [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) — Langkah konfigurasi database, RLS, Storage, dan SMTP.
* [DEPLOYMENT.md](./DEPLOYMENT.md) — Panduan deploy ke Vercel serta daftar periksa peluncuran.

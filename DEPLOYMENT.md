# Panduan Deployment ke Vercel — Nikah Kit

Dokumen ini memandu pemilik produk menyiapkan infrastruktur produksi **Supabase + Vercel** secara mandiri tanpa rahasia tertanam di repositori.

---

## 1. Persiapan Supabase (Sebelum Deploy)
Pastikan seluruh langkah pada [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) sudah dijalankan:
1. Pendaftaran publik dimatikan (*Allow new users to sign up = OFF*).
2. SMTP kustom aktif dan sudah diuji ke email eksternal.
3. Migrasi `supabase/migrations/001_schema_and_rls.sql` dan `002_rpc_and_storage.sql` sudah dijalankan tanpa error.
4. Bucket privat `wedding-media` sudah terbentuk (`Public = OFF`).
5. Minimal satu akun Admin telah ditambahkan ke tabel `public.admin_roles`.

## 2. Checklist Paket & Biaya (PRD Bagian 7)
* Gunakan paket komersial **Vercel Pro** untuk penggunaan penjualan komersial (paket Hobby hanya untuk nonkomersial).
* Siapkan kontak bantuan resmi (email `christoporuschandra72@gmail.com`) dan Syarat Layanan terkait akses seumur hidup & mekanisme unduh arsip ZIP.

## 3. Langkah Deploy ke Vercel
1. Unggah repositori ke GitHub (pastikan `.env.local` **tidak** ter-commit — sudah tercantum di `.gitignore`).
2. Masuk ke dashboard Vercel → **Add New → Project** → pilih repositori `Nikah-Kit`.
3. Pada bagian **Build & Output Settings**, biarkan default Next.js (`npm run build`).
4. Pada **Environment Variables**, masukkan seluruh variabel berikut untuk lingkungan **Production** (dan **Preview** jika memakai proyek Supabase terpisah):
   * `NEXT_PUBLIC_APP_URL` = `https://domain-anda.vercel.app` (atau domain kustom Anda)
   * `NEXT_PUBLIC_SUPABASE_URL` = URL proyek Supabase Anda
   * `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `anon` key Supabase
   * `SUPABASE_SERVICE_ROLE_KEY` = `service_role` key Supabase (**JANGAN centang atau beri prefix `NEXT_PUBLIC_`**)
   * `LICENSE_HMAC_SECRET` = string acak min. 32 karakter
   * `NEXT_PUBLIC_DEMO_MODE` = `false`
5. Klik **Deploy**.

## 4. Konfigurasi Redirect URL di Supabase Setelah Deploy
Setelah domain produksi Vercel aktif:
1. Buka **Supabase → Authentication → URL Configuration**.
2. Isi **Site URL** dengan URL produksi Anda (mis. `https://nikahkit.id`).
3. Tambahkan ke **Redirect URLs**:
   * `https://domain-anda/auth/callback`
   * `https://domain-anda/reset-password`

## 5. Verifikasi Pasca-Deploy (Wajib Sebelum Penjualan)
1. Buka `/admin`, login dengan akun Admin, buat satu akun pembeli uji, pastikan email tautan password diterima, dan klaim kode lisensi di perangkat 1 & 2.
2. Uji perangkat ke-3 untuk memastikan prompt pemilihan/penggantian slot perangkat aktif muncul dan berfungsi atomik.
3. Uji penonaktifan lisensi (`Tangguhkan`) di `/admin` dan pastikan data serta gambar moodboard langsung tertolak hingga dipulihkan.
4. Pastikan tombol **Unduh Semua Data (.ZIP)** menghasilkan berkas `.xlsx` dan gambar moodboard tanpa menyertakan password, token, atau kode lisensi.

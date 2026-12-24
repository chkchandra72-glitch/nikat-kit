# Panduan Konfigurasi Supabase — Nikah Kit

Ikuti langkah-langkah berikut secara berurutan pada dashboard [Supabase](https://supabase.com) setelah Anda membuat proyek baru.

---

## 1. Nonaktifkan Registrasi Publik (Wajib · Aturan L01 & Keamanan)
Nikah Kit tidak mengizinkan pendaftaran publik. Akun pembeli hanya dibuat oleh Admin.
1. Buka **Authentication → Providers → Email**.
2. Pastikan **Enable Email provider** aktif.
3. Buka **Authentication → Sign In / Providers** (atau **User Signups**).
4. **Matikan (OFF)** opsi **Allow new users to sign up**.
5. Nonaktifkan seluruh penyedia OAuth publik (Google, GitHub, dll.).

## 2. Konfigurasi SMTP Kustom (PRD Bagian 7)
Agar tautan penetapan kata sandi dan pemulihan password terkirim ke email pelanggan nyata:
1. Buka menu **Authentication** (ikon gembok di sidebar paling kiri), lalu di bagian **CONFIGURATION** pilih **Emails** (atau **Notifications → Email**) dan buka tab **SMTP Settings**.
   *(Pada dashboard Supabase versi baru, pengaturan SMTP berada di dalam menu **Authentication → Emails**, bukan di Project Settings).*
2. Aktifkan **Enable Custom SMTP** dan isi kredensial penyedia email Anda (misalnya Resend, Postmark, Brevo, atau SMTP domain resmi Anda).
3. Atur **Sender Email** dan **Sender Name** (`Nikah Kit`).
4. Uji kirim email pemulihan ke alamat email eksternal di luar tim proyek sebelum membuka penjualan.

> **Catatan uji coba awal:** Jika saat ini Anda baru menguji ke akun email milik Anda sendiri (anggota organisasi Supabase), Anda bisa melewati langkah SMTP sementara dengan memakai email bawaan Supabase, lalu mengaktifkan Custom SMTP sebelum penjualan dibuka ke pembeli luar.

## 3. Jalankan SQL Migration (Skema, RLS, RPC & Storage)
1. Buka **SQL Editor → New Query**.
2. Salin seluruh isi berkas `supabase/migrations/001_schema_and_rls.sql`, tempel ke editor, lalu klik **Run**.
3. Buat query baru, salin seluruh isi berkas `supabase/migrations/002_rpc_and_storage.sql`, tempel, lalu klik **Run**.
4. Pastikan tidak ada pesan error. Periksa di **Table Editor** bahwa tabel `admin_roles`, `licenses`, `device_sessions`, `weddings`, `events`, `tasks`, `documents`, `rundown_items`, `vendors`, `budget_items`, `installments`, `payments`, `savings_entries`, `guests`, `guest_events`, `gifts`, `notes`, `inspirations`, dan `announcements` sudah terbentuk.
5. Periksa di **Storage** bahwa bucket privat `wedding-media` (Public = OFF) telah dibuat.

## 4. Daftarkan Akun Admin Pertama
Karena pendaftaran publik dimatikan, buat akun Admin Anda terlebih dahulu:
1. Buka **Authentication → Users → Add user → Create new user**.
2. Masukkan email admin Anda (misalnya `christoporuschandra72@gmail.com`) dan kata sandi kuat, centang **Auto Confirm User**.
3. Salin **User UID** yang baru terbentuk.
4. Buka **SQL Editor** dan jalankan perintah berikut (ganti `<ADMIN_USER_UID>`):
   ```sql
   INSERT INTO public.admin_roles (user_id)
   VALUES ('<ADMIN_USER_UID>')
   ON CONFLICT (user_id) DO NOTHING;
   ```
5. Sangat disarankan mengaktifkan **MFA (TOTP)** untuk akun admin di pengaturan keamanan.

## 5. Ambil Kunci API & Siapkan Environment Variables
1. Buka **Project Settings → Data API** untuk menyalin URL dasar proyek (format `https://<id-proyek>.supabase.co`, **tanpa** akhiran `/rest/v1`) untuk `NEXT_PUBLIC_SUPABASE_URL`.
2. Buka **Project Settings → API Keys** (jika menggunakan tampilan baru, klik tab **Legacy anon, service_role API keys** atau salin *Publishable key* & *Secret key*):
   - `NEXT_PUBLIC_SUPABASE_URL` → *Project URL*
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → *anon / public key*
   - `SUPABASE_SERVICE_ROLE_KEY` → *service_role secret key* (**jangan pernah diberi awalan `NEXT_PUBLIC_`**)
3. Buat string acak minimal 32 karakter (misalnya lewat `openssl rand -hex 32`) untuk `LICENSE_HMAC_SECRET`.
4. Pastikan `NEXT_PUBLIC_DEMO_MODE=false` pada lingkungan produksi.

## 6. Kebijakan Backup & Pemulihan (PRD Bagian 6.7)
* Aktifkan **Scheduled Backups / Point-in-Time Recovery** sesuai paket Supabase yang Anda gunakan.
* Lakukan uji pemulihan (*restore*) ke proyek staging terpisah secara berkala.
* Jangan menjadwalkan penghapusan otomatis data pernikahan setelah tanggal acara lewat (akses berlaku selamanya).

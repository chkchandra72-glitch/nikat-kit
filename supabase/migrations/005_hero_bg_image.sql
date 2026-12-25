-- =============================================================================
-- Nikah Kit · Migrasi 005: Foto Latar Kartu Hero Beranda (F16 / Personalisasi)
-- Aman dijalankan pada database yang sudah berisi data.
-- =============================================================================

ALTER TABLE public.weddings
  ADD COLUMN IF NOT EXISTS hero_image_path TEXT;

-- =============================================================================
-- Nikah Kit · Migrasi 006: Kategori Kustom Manual untuk Vendor & Pos Biaya
-- Mengizinkan input kategori bebas saat memilih "Lainnya" (mis. MUA, MC, WO, Souvenir).
-- Aman dijalankan pada database yang sudah berisi data.
-- =============================================================================

ALTER TABLE public.vendors
  DROP CONSTRAINT IF EXISTS vendors_category_check;

ALTER TABLE public.vendors
  ADD CONSTRAINT vendors_category_check CHECK (char_length(trim(category)) > 0);

ALTER TABLE public.budget_items
  DROP CONSTRAINT IF EXISTS budget_items_category_check;

ALTER TABLE public.budget_items
  ADD CONSTRAINT budget_items_category_check CHECK (char_length(trim(category)) > 0);

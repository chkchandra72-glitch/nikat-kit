-- =============================================================================
-- Nikah Kit · Migrasi 001: Skema Database, Relasi & Row Level Security (RLS)
-- Jalankan di Supabase SQL Editor secara berurutan (001 lalu 002).
-- Acuan: PRD.md v1.0 Bagian 3 (L01-L08), Bagian 4 (F01-F30), Bagian 6
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. PERAN ADMIN & SISTEM LISENSI (L01-L07)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.admin_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.licenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_ref TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  code_digest TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'active', 'suspended')),
  previous_status TEXT CHECK (previous_status IN ('available', 'active')),
  claimed_at TIMESTAMPTZ,
  suspended_reason TEXT,
  suspended_at TIMESTAMPTZ,
  failed_claim_attempts INT NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.license_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  license_id UUID NOT NULL REFERENCES public.licenses(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.device_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  license_id UUID NOT NULL REFERENCES public.licenses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  auth_session_id TEXT UNIQUE NOT NULL,
  device_label TEXT NOT NULL,
  last_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 2. WEDDING PLANNER & ACARA (Bag. 2.5-2.6, F01, F02, F16)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.weddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  license_id UUID UNIQUE NOT NULL REFERENCES public.licenses(id) ON DELETE CASCADE,
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  couple_name TEXT NOT NULL DEFAULT 'Pasangan',
  budget_cap BIGINT NOT NULL DEFAULT 0 CHECK (budget_cap >= 0),
  active_plan TEXT NOT NULL DEFAULT 'A' CHECK (active_plan IN ('A', 'B')),
  theme TEXT NOT NULL DEFAULT 'ivory-sage' CHECK (theme IN ('ivory-sage', 'rose', 'midnight')),
  hero_bg_color TEXT NOT NULL DEFAULT '#E2EBE3',
  hero_motif TEXT NOT NULL DEFAULT 'leaf' CHECK (hero_motif IN ('leaf', 'floral', 'none')),
  hero_image_path TEXT,
  profile_image_path TEXT,
  primary_event_id UUID,
  target_guest_count INT NOT NULL DEFAULT 0 CHECK (target_guest_count >= 0),
  savings_target BIGINT NOT NULL DEFAULT 0 CHECK (savings_target >= 0),
  savings_target_date DATE,
  wa_template TEXT NOT NULL DEFAULT 'Halo {nama}, dengan penuh syukur kami mengundangmu ke acara {acara} pernikahan {pasangan} pada {tanggal} di {tempat}. Kehadiran dan doa restumu sangat berarti bagi kami.',
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  event_date DATE,
  event_time TEXT NOT NULL DEFAULT '09:00',
  timezone TEXT NOT NULL DEFAULT 'WIB',
  location TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 3. PERSIAPAN: TUGAS, DOKUMEN, RUNDOWN (F03, F22, F13)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  template_key TEXT,
  offset_days INT,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Umum',
  party TEXT NOT NULL DEFAULT 'Bersama' CHECK (party IN ('Bersama', 'Pria', 'Wanita')),
  due_date DATE,
  manual_override BOOLEAN NOT NULL DEFAULT false,
  needs_review BOOLEAN NOT NULL DEFAULT false,
  completed BOOLEAN NOT NULL DEFAULT false,
  note TEXT NOT NULL DEFAULT '',
  is_template BOOLEAN NOT NULL DEFAULT false,
  version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  party TEXT NOT NULL DEFAULT 'Bersama' CHECK (party IN ('Pria', 'Wanita', 'Bersama')),
  status TEXT NOT NULL DEFAULT 'Belum' CHECK (status IN ('Belum', 'Proses', 'Selesai')),
  due_date DATE,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rundown_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  title TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  pic TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 4. KEUANGAN, VENDOR & SESERAHAN (F04-F08, F12, F30)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Lainnya' CHECK (category IN ('Venue', 'Katering', 'Dekorasi', 'Busana', 'Dokumentasi', 'Lainnya')),
  phone TEXT NOT NULL DEFAULT '',
  link TEXT NOT NULL DEFAULT '',
  event_id TEXT NOT NULL DEFAULT 'shared',
  status TEXT NOT NULL DEFAULT 'Penjajakan' CHECK (status IN ('Penjajakan', 'Deal', 'Batal')),
  quoted_amount BIGINT CHECK (quoted_amount IS NULL OR quoted_amount >= 0),
  deal_amount BIGINT CHECK (deal_amount IS NULL OR deal_amount >= 0),
  pros TEXT NOT NULL DEFAULT '',
  cons TEXT NOT NULL DEFAULT '',
  image_path TEXT,
  archived BOOLEAN NOT NULL DEFAULT false,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.budget_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Lainnya' CHECK (category IN ('Venue', 'Katering', 'Dekorasi', 'Busana', 'Dokumentasi', 'Lainnya')),
  event_id TEXT NOT NULL DEFAULT 'shared',
  plan_a BIGINT CHECK (plan_a IS NULL OR plan_a >= 0),
  plan_b BIGINT CHECK (plan_b IS NULL OR plan_b >= 0),
  agreed_amount BIGINT CHECK (agreed_amount IS NULL OR agreed_amount >= 0),
  vendor_id UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.installments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  vendor_id UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
  budget_item_id UUID NOT NULL REFERENCES public.budget_items(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_date DATE NOT NULL,
  amount BIGINT NOT NULL CHECK (amount > 0),
  paid_amount BIGINT NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  installment_id UUID REFERENCES public.installments(id) ON DELETE SET NULL,
  budget_item_id UUID NOT NULL REFERENCES public.budget_items(id) ON DELETE CASCADE,
  vendor_id UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  amount BIGINT NOT NULL CHECK (amount > 0),
  paid_at DATE NOT NULL DEFAULT CURRENT_DATE,
  source TEXT NOT NULL DEFAULT 'other' CHECK (source IN ('savings', 'other')),
  idempotency_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (wedding_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS public.savings_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('initial', 'deposit', 'withdrawal')),
  amount BIGINT NOT NULL CHECK (amount > 0),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT NOT NULL DEFAULT '',
  payment_id UUID UNIQUE REFERENCES public.payments(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  party TEXT NOT NULL DEFAULT 'Pria' CHECK (party IN ('Pria', 'Wanita')),
  quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price BIGINT NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  actual_amount BIGINT CHECK (actual_amount IS NULL OR actual_amount >= 0),
  purchased BOOLEAN NOT NULL DEFAULT false,
  link TEXT NOT NULL DEFAULT '',
  budget_item_id UUID REFERENCES public.budget_items(id) ON DELETE SET NULL,
  linked_payment_id UUID REFERENCES public.payments(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 5. TAMU, CATATAN, MOODBOARD & PENGUMUMAN (F09, F15, F17, L07)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.guests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  group_name TEXT NOT NULL DEFAULT 'Umum',
  phone TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.guest_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  guest_id UUID NOT NULL REFERENCES public.guests(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  pax INT NOT NULL CHECK (pax > 0),
  UNIQUE (guest_id, event_id)
);

CREATE TABLE IF NOT EXISTS public.notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  version INT NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.inspirations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('image', 'link')),
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Dekorasi' CHECK (category IN ('Dekorasi', 'Busana', 'Seserahan', 'Lainnya')),
  object_path TEXT,
  external_url TEXT,
  size_kb INT,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.committee_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  event_id TEXT NOT NULL DEFAULT 'shared',
  phone TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.announcement_dismissals (
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  announcement_id UUID NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  dismissed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (wedding_id, announcement_id)
);

-- Indeks performa
CREATE INDEX IF NOT EXISTS idx_events_wedding ON public.events(wedding_id);
CREATE INDEX IF NOT EXISTS idx_tasks_wedding ON public.tasks(wedding_id);
CREATE INDEX IF NOT EXISTS idx_documents_wedding ON public.documents(wedding_id);
CREATE INDEX IF NOT EXISTS idx_rundown_wedding_event ON public.rundown_items(wedding_id, event_id);
CREATE INDEX IF NOT EXISTS idx_vendors_wedding ON public.vendors(wedding_id);
CREATE INDEX IF NOT EXISTS idx_budget_wedding ON public.budget_items(wedding_id);
CREATE INDEX IF NOT EXISTS idx_payments_wedding ON public.payments(wedding_id);
CREATE INDEX IF NOT EXISTS idx_guests_wedding ON public.guests(wedding_id);
CREATE INDEX IF NOT EXISTS idx_guest_events_wedding ON public.guest_events(wedding_id);
CREATE INDEX IF NOT EXISTS idx_notes_wedding ON public.notes(wedding_id);
CREATE INDEX IF NOT EXISTS idx_inspirations_wedding ON public.inspirations(wedding_id);
CREATE INDEX IF NOT EXISTS idx_device_sessions_license ON public.device_sessions(license_id) WHERE revoked_at IS NULL;

-- -----------------------------------------------------------------------------
-- 6. FUNGSI PEMBANTU KEAMANAN & ISOLASI DATA (L06, L07)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_roles WHERE user_id = auth.uid()
  );
$$;

-- Memastikan pengguna adalah pemilik wedding DAN lisensinya berstatus 'active'.
-- Admin sengaja TIDAK diberi akses ke fungsi ini agar zero-planner-access terjaga (L07).
CREATE OR REPLACE FUNCTION public.has_active_planner_access(target_wedding_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.weddings w
    JOIN public.licenses l ON l.id = w.license_id
    WHERE w.id = target_wedding_id
      AND w.user_id = auth.uid()
      AND l.user_id = auth.uid()
      AND l.status = 'active'
  );
$$;

-- -----------------------------------------------------------------------------
-- 7. AKTIFKAN ROW LEVEL SECURITY (RLS) PADA SELURUH TABEL
-- -----------------------------------------------------------------------------

ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.licenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.license_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rundown_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.savings_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guest_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inspirations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.committee_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcement_dismissals ENABLE ROW LEVEL SECURITY;

-- Kebijakan admin_roles: hanya baca status diri sendiri; penulisan hanya via SQL Editor / service_role
CREATE POLICY "admin_roles_select_self" ON public.admin_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Kebijakan licenses: pemilik lisensi bisa membaca status miliknya sendiri; admin bisa membaca semua metadata lisensi
CREATE POLICY "licenses_select_owner_or_admin" ON public.licenses
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

-- Kebijakan license_events: hanya admin yang membaca audit lisensi
CREATE POLICY "license_events_admin_select" ON public.license_events
  FOR SELECT TO authenticated
  USING (public.is_admin());

-- Kebijakan device_sessions: hanya pemilik yang bisa melihat dan mencabut sesinya sendiri
CREATE POLICY "device_sessions_owner_all" ON public.device_sessions
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Kebijakan weddings: HANYA pemilik dengan lisensi aktif (bukan admin)
CREATE POLICY "weddings_owner_active" ON public.weddings
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(id))
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.licenses l
      WHERE l.id = license_id AND l.user_id = auth.uid() AND l.status = 'active'
    )
  );

-- Macro kebijakan seragam untuk seluruh tabel turunan wedding_id
CREATE POLICY "events_owner_active" ON public.events
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(wedding_id))
  WITH CHECK (public.has_active_planner_access(wedding_id));

CREATE POLICY "tasks_owner_active" ON public.tasks
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(wedding_id))
  WITH CHECK (public.has_active_planner_access(wedding_id));

CREATE POLICY "documents_owner_active" ON public.documents
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(wedding_id))
  WITH CHECK (public.has_active_planner_access(wedding_id));

CREATE POLICY "rundown_owner_active" ON public.rundown_items
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(wedding_id))
  WITH CHECK (public.has_active_planner_access(wedding_id));

CREATE POLICY "vendors_owner_active" ON public.vendors
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(wedding_id))
  WITH CHECK (public.has_active_planner_access(wedding_id));

CREATE POLICY "budget_items_owner_active" ON public.budget_items
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(wedding_id))
  WITH CHECK (public.has_active_planner_access(wedding_id));

CREATE POLICY "installments_owner_active" ON public.installments
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(wedding_id))
  WITH CHECK (public.has_active_planner_access(wedding_id));

CREATE POLICY "payments_owner_active" ON public.payments
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(wedding_id))
  WITH CHECK (public.has_active_planner_access(wedding_id));

CREATE POLICY "savings_entries_owner_active" ON public.savings_entries
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(wedding_id))
  WITH CHECK (public.has_active_planner_access(wedding_id));

CREATE POLICY "guests_owner_active" ON public.guests
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(wedding_id))
  WITH CHECK (public.has_active_planner_access(wedding_id));

CREATE POLICY "guest_events_owner_active" ON public.guest_events
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(wedding_id))
  WITH CHECK (public.has_active_planner_access(wedding_id));

CREATE POLICY "gifts_owner_active" ON public.gifts
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(wedding_id))
  WITH CHECK (public.has_active_planner_access(wedding_id));

CREATE POLICY "notes_owner_active" ON public.notes
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(wedding_id))
  WITH CHECK (public.has_active_planner_access(wedding_id));

CREATE POLICY "inspirations_owner_active" ON public.inspirations
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(wedding_id))
  WITH CHECK (public.has_active_planner_access(wedding_id));

CREATE POLICY "committee_members_owner_active" ON public.committee_members
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(wedding_id))
  WITH CHECK (public.has_active_planner_access(wedding_id));

-- Kebijakan pengumuman: semua user terautentikasi boleh baca yang dipublikasikan; hanya admin boleh menulis
CREATE POLICY "announcements_read_published" ON public.announcements
  FOR SELECT TO authenticated
  USING (is_published = true OR public.is_admin());

CREATE POLICY "announcements_admin_write" ON public.announcements
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "announcement_dismissals_owner" ON public.announcement_dismissals
  FOR ALL TO authenticated
  USING (public.has_active_planner_access(wedding_id))
  WITH CHECK (public.has_active_planner_access(wedding_id));

-- -----------------------------------------------------------------------------
-- 8. IZIN SKEMA & TABEL (RLS tetap membatasi seluruh akses baris per pengguna)
-- -----------------------------------------------------------------------------

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;


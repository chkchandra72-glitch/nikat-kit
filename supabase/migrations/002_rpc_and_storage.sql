-- =============================================================================
-- Nikah Kit · Migrasi 002: RPC Atomik, Sesi 2 Perangkat & Storage Privat
-- Jalankan setelah 001_schema_and_rls.sql di Supabase SQL Editor.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. RPC KLAIM KODE LISENSI ATOMIK (L01, L02, U02)
-- Menjamin klaim serentak hanya membuat satu planner & langsung mendaftarkan sesi.
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.claim_license_and_init_planner(
  p_code_digest TEXT,
  p_auth_session_id TEXT,
  p_device_label TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_lic public.licenses%ROWTYPE;
  v_wedding_id UUID;
  v_active_sessions INT;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'UNAUTHENTICATED');
  END IF;

  -- Kunci baris lisensi untuk mencegah race condition klaim serentak
  SELECT * INTO v_lic
  FROM public.licenses
  WHERE user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_CODE');
  END IF;

  IF v_lic.status = 'suspended' THEN
    RETURN jsonb_build_object('ok', false, 'code', 'SUSPENDED');
  END IF;

  IF v_lic.locked_until IS NOT NULL AND v_lic.locked_until > now() THEN
    RETURN jsonb_build_object('ok', false, 'code', 'RATE_LIMITED', 'locked_until', v_lic.locked_until);
  END IF;

  -- Jika sudah aktif (misal perangkat kedua mengklaim ulang kode yang sama), cocokkan digest
  IF v_lic.code_digest <> p_code_digest THEN
    UPDATE public.licenses
    SET
      failed_claim_attempts = failed_claim_attempts + 1,
      locked_until = CASE
        WHEN failed_claim_attempts + 1 >= 5 THEN now() + interval '15 minutes'
        ELSE NULL
      END
    WHERE id = v_lic.id;
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_CODE');
  END IF;

  -- Aktifkan lisensi bila masih 'available'
  IF v_lic.status = 'available' THEN
    UPDATE public.licenses
    SET
      status = 'active',
      claimed_at = now(),
      failed_claim_attempts = 0,
      locked_until = NULL
    WHERE id = v_lic.id;

    INSERT INTO public.license_events (license_id, actor_user_id, action, reason)
    VALUES (v_lic.id, v_uid, 'claimed', 'Aktivasi kode oleh pemilik akun');
  ELSE
    UPDATE public.licenses
    SET failed_claim_attempts = 0, locked_until = NULL
    WHERE id = v_lic.id;
  END IF;

  -- Buat tepat 1 planner bila belum ada
  INSERT INTO public.weddings (license_id, user_id)
  VALUES (v_lic.id, v_uid)
  ON CONFLICT (license_id) DO NOTHING;

  SELECT id INTO v_wedding_id FROM public.weddings WHERE license_id = v_lic.id;

  -- Daftarkan sesi perangkat bila belum terdaftar dan slot < 2
  IF NOT EXISTS (
    SELECT 1 FROM public.device_sessions
    WHERE license_id = v_lic.id AND auth_session_id = p_auth_session_id AND revoked_at IS NULL
  ) THEN
    SELECT COUNT(*) INTO v_active_sessions
    FROM public.device_sessions
    WHERE license_id = v_lic.id AND revoked_at IS NULL;

    IF v_active_sessions >= 2 THEN
      RETURN jsonb_build_object(
        'ok', false,
        'code', 'DEVICE_LIMIT_REACHED',
        'wedding_id', v_wedding_id
      );
    END IF;

    INSERT INTO public.device_sessions (license_id, user_id, auth_session_id, device_label)
    VALUES (v_lic.id, v_uid, p_auth_session_id, COALESCE(NULLIF(p_device_label, ''), 'Perangkat Browser'))
    ON CONFLICT (auth_session_id) DO UPDATE
      SET last_seen = now(), revoked_at = NULL, device_label = EXCLUDED.device_label;
  END IF;

  RETURN jsonb_build_object('ok', true, 'wedding_id', v_wedding_id);
END;
$$;

-- -----------------------------------------------------------------------------
-- 2. RPC PENDAFTARAN / PENGGANTIAN ATOMIK SLOT 2 PERANGKAT (L04, L05, U02)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.register_or_replace_device_session(
  p_auth_session_id TEXT,
  p_device_label TEXT,
  p_replace_session_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_lic public.licenses%ROWTYPE;
  v_active_count INT;
  v_sessions JSONB;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'UNAUTHENTICATED');
  END IF;

  SELECT * INTO v_lic
  FROM public.licenses
  WHERE user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'NO_LICENSE');
  END IF;

  IF v_lic.status = 'suspended' THEN
    RETURN jsonb_build_object('ok', false, 'code', 'SUSPENDED');
  END IF;

  IF v_lic.status = 'available' THEN
    RETURN jsonb_build_object('ok', false, 'code', 'NEEDS_ACTIVATION');
  END IF;

  -- Jika sesi saat ini sudah terdaftar aktif, perbarui last_seen saja
  IF EXISTS (
    SELECT 1 FROM public.device_sessions
    WHERE license_id = v_lic.id AND auth_session_id = p_auth_session_id AND revoked_at IS NULL
  ) THEN
    UPDATE public.device_sessions
    SET last_seen = now()
    WHERE license_id = v_lic.id AND auth_session_id = p_auth_session_id;
    RETURN jsonb_build_object('ok', true);
  END IF;

  -- Jika diminta mengganti satu sesi lama secara atomik
  IF p_replace_session_id IS NOT NULL THEN
    UPDATE public.device_sessions
    SET revoked_at = now()
    WHERE id = p_replace_session_id AND license_id = v_lic.id AND revoked_at IS NULL;
  END IF;

  SELECT COUNT(*) INTO v_active_count
  FROM public.device_sessions
  WHERE license_id = v_lic.id AND revoked_at IS NULL;

  IF v_active_count >= 2 THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', id,
      'device_label', device_label,
      'last_seen', last_seen
    ) ORDER BY last_seen ASC), '[]'::jsonb)
    INTO v_sessions
    FROM public.device_sessions
    WHERE license_id = v_lic.id AND revoked_at IS NULL;

    RETURN jsonb_build_object(
      'ok', false,
      'code', 'DEVICE_LIMIT_REACHED',
      'sessions', v_sessions
    );
  END IF;

  INSERT INTO public.device_sessions (license_id, user_id, auth_session_id, device_label)
  VALUES (v_lic.id, v_uid, p_auth_session_id, COALESCE(NULLIF(p_device_label, ''), 'Perangkat Browser'))
  ON CONFLICT (auth_session_id) DO UPDATE
    SET revoked_at = NULL, last_seen = now(), device_label = EXCLUDED.device_label;

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- -----------------------------------------------------------------------------
-- 3. RPC PEMBAYARAN IDEMPOTEN & PENARIKAN TABUNGAN TERTAUT (F06, F08, U06)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.record_payment_atomic(
  p_wedding_id UUID,
  p_budget_item_id UUID,
  p_vendor_id UUID,
  p_installment_id UUID,
  p_title TEXT,
  p_amount BIGINT,
  p_paid_at DATE,
  p_source TEXT,
  p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_agreed BIGINT;
  v_paid_so_far BIGINT;
  v_existing_id UUID;
  v_payment_id UUID;
BEGIN
  IF NOT public.has_active_planner_access(p_wedding_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Akses planner tidak aktif.');
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Nominal pembayaran harus lebih dari nol.');
  END IF;

  -- Idempoten: jika kunci permintaan sudah ada, kembalikan tanpa menggandakan transaksi
  SELECT id INTO v_existing_id
  FROM public.payments
  WHERE wedding_id = p_wedding_id AND idempotency_key = p_idempotency_key;

  IF FOUND THEN
    RETURN jsonb_build_object('ok', true, 'id', v_existing_id, 'deduplicated', true);
  END IF;

  -- Kunci pos anggaran agar pengecekan batas kewajiban aman terhadap klik ganda
  SELECT agreed_amount INTO v_agreed
  FROM public.budget_items
  WHERE id = p_budget_item_id AND wedding_id = p_wedding_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Pos biaya tidak ditemukan.');
  END IF;

  IF v_agreed IS NOT NULL THEN
    SELECT COALESCE(SUM(amount), 0) INTO v_paid_so_far
    FROM public.payments
    WHERE wedding_id = p_wedding_id AND budget_item_id = p_budget_item_id;

    IF v_paid_so_far + p_amount > v_agreed THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Nominal melebihi sisa kewajiban kontrak.');
    END IF;
  END IF;

  INSERT INTO public.payments (
    wedding_id, installment_id, budget_item_id, vendor_id, title, amount, paid_at, source, idempotency_key
  )
  VALUES (
    p_wedding_id, p_installment_id, p_budget_item_id, p_vendor_id, p_title, p_amount, p_paid_at, p_source, p_idempotency_key
  )
  RETURNING id INTO v_payment_id;

  IF p_installment_id IS NOT NULL THEN
    UPDATE public.installments
    SET paid_amount = LEAST(amount, paid_amount + p_amount)
    WHERE id = p_installment_id AND wedding_id = p_wedding_id;
  END IF;

  IF p_source = 'savings' THEN
    INSERT INTO public.savings_entries (wedding_id, type, amount, date, note, payment_id)
    VALUES (p_wedding_id, 'withdrawal', p_amount, p_paid_at, 'Pembayaran tertaut: ' || p_title, v_payment_id);
  END IF;

  RETURN jsonb_build_object('ok', true, 'id', v_payment_id);
END;
$$;

-- -----------------------------------------------------------------------------
-- 4. RPC SUNTING CATATAN DENGAN OPTIMISTIC LOCKING (L08, F15, U08)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.save_note_optimistic(
  p_wedding_id UUID,
  p_note_id UUID,
  p_title TEXT,
  p_content TEXT,
  p_event_id UUID,
  p_expected_version INT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.notes%ROWTYPE;
BEGIN
  IF NOT public.has_active_planner_access(p_wedding_id) THEN
    RETURN jsonb_build_object('ok', false, 'code', 'FORBIDDEN');
  END IF;

  IF p_note_id IS NULL THEN
    INSERT INTO public.notes (wedding_id, title, content, event_id, version, updated_at)
    VALUES (p_wedding_id, p_title, p_content, p_event_id, 1, now())
    RETURNING * INTO v_row;
    RETURN jsonb_build_object('ok', true, 'note', to_jsonb(v_row));
  END IF;

  UPDATE public.notes
  SET
    title = p_title,
    content = p_content,
    event_id = p_event_id,
    version = version + 1,
    updated_at = now()
  WHERE id = p_note_id
    AND wedding_id = p_wedding_id
    AND version = p_expected_version
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'VERSION_CONFLICT');
  END IF;

  RETURN jsonb_build_object('ok', true, 'note', to_jsonb(v_row));
END;
$$;

-- -----------------------------------------------------------------------------
-- 5. SUPABASE STORAGE BUCKET PRIVAT & KEBIJAKAN RLS (F17, Bag. 6.5)
-- -----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'wedding-media',
  'wedding-media',
  false,
  524288, -- 512 KB limit di sisi server (batas klien 500 KB)
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
  SET public = false, file_size_limit = 524288;

-- Pemilik dengan lisensi aktif saja yang boleh baca/tulis objek dalam foldernya (<user_id>/...)
CREATE POLICY "wedding_media_owner_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'wedding-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM public.licenses l
      WHERE l.user_id = auth.uid() AND l.status = 'active'
    )
  );

CREATE POLICY "wedding_media_owner_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'wedding-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM public.licenses l
      WHERE l.user_id = auth.uid() AND l.status = 'active'
    )
  );

CREATE POLICY "wedding_media_owner_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'wedding-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM public.licenses l
      WHERE l.user_id = auth.uid() AND l.status = 'active'
    )
  );

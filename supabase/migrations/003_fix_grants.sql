-- Jalankan skrip ini di Supabase SQL Editor untuk memastikan izin tabel (GRANT)
-- aktif bagi authenticated & service_role serta mendaftarkan akun admin Anda.

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

INSERT INTO public.admin_roles (user_id)
SELECT id FROM auth.users WHERE email = 'christoporuschandra72@gmail.com'
ON CONFLICT (user_id) DO NOTHING;

SELECT u.email, a.user_id AS admin_registered
FROM auth.users u
LEFT JOIN public.admin_roles a ON a.user_id = u.id
WHERE u.email = 'christoporuschandra72@gmail.com';

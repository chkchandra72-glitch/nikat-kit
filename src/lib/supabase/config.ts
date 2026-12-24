export function normalizeSupabaseUrl(raw: string): string {
  return raw.trim().replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function isDemoModeAllowed(): boolean {
  // Mode demo hanya diizinkan bila diaktifkan secara eksplisit lewat NEXT_PUBLIC_DEMO_MODE=true
  // dan tidak pernah aktif di akun pembeli produksi.
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true";
}

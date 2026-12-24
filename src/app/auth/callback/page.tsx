"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      if (!isSupabaseConfigured()) {
        setErrorMsg("Konfigurasi Supabase belum tersedia.");
        return;
      }

      const supabase = createBrowserSupabaseClient();
      const url = new URL(window.location.href);
      const next = url.searchParams.get("next") || "/reset-password";
      const safeNext = next.startsWith("/") ? next : "/reset-password";

      const code = url.searchParams.get("code");
      const tokenHash = url.searchParams.get("token_hash");
      const otpType = url.searchParams.get("type");
      const urlError = url.searchParams.get("error_description") || url.searchParams.get("error");

      if (urlError) {
        setErrorMsg("Tautan sudah kedaluwarsa atau tidak valid. Minta admin mengirim ulang tautan.");
        return;
      }

      try {
        // 1. Alur PKCE (?code=...)
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
          router.replace(safeNext);
          return;
        }

        // 2. Alur Token Hash (?token_hash=...&type=invite|recovery)
        if (tokenHash && otpType) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: otpType as "invite" | "recovery" | "email",
          });
          if (error) throw error;
          router.replace(safeNext);
          return;
        }

        // 3. Alur Implicit Fragment (#access_token=...&refresh_token=...) dari inviteUserByEmail server
        if (window.location.hash) {
          const hashParams = new URLSearchParams(window.location.hash.slice(1));
          const accessToken = hashParams.get("access_token");
          const refreshToken = hashParams.get("refresh_token");
          const hashErr = hashParams.get("error_description") || hashParams.get("error");
          if (hashErr) {
            setErrorMsg("Tautan undangan sudah dipakai atau kedaluwarsa. Klik Kirim Ulang Tautan di Admin.");
            return;
          }
          if (accessToken && refreshToken) {
            const { error } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
            if (error) throw error;
            router.replace(safeNext);
            return;
          }
        }

        // 4. Jika sesi sudah aktif otomatis
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          router.replace(safeNext);
          return;
        }

        setErrorMsg("Tautan tidak membawa token sesi yang valid. Minta admin mengirim ulang tautan.");
      } catch {
        setErrorMsg("Gagal memproses tautan. Minta admin mengirim ulang tautan kata sandi.");
      }
    };

    run();
  }, [router]);

  return (
    <main className="min-h-screen bg-[#FAF8F4] text-[#20342F] flex items-center justify-center p-5">
      <div className="w-full max-w-[400px] bg-white border border-[#E6E1D8] rounded-2xl p-6 text-center space-y-3">
        <h1 className="font-serif-display text-2xl font-semibold">Nikah Kit</h1>
        {errorMsg ? (
          <>
            <p className="text-sm text-[#B43C3C]">{errorMsg}</p>
            <Link
              href="/"
              className="inline-flex items-center justify-center w-full h-11 rounded-xl bg-[#355E52] text-white text-sm font-semibold"
            >
              Kembali ke Masuk
            </Link>
          </>
        ) : (
          <p className="text-sm text-[#5B6D68]">Memverifikasi tautan dan menyiapkan halaman kata sandi...</p>
        )}
      </div>
    </main>
  );
}

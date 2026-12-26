"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  Lock,
  Mail,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { BrandLogo } from "./BrandLogo";
import { useWedding } from "./WeddingContext";

export function AuthScreens() {
  const {
    state,
    isLiveSupabase,
    demoModeAllowed,
    pendingDeviceSessions,
    authMode,
    setAuthMode,
    loginWithSupabase,
    loginDemo,
    simulateThirdDeviceLogin,
    replaceDeviceSession,
    claimCode,
    completeOnboarding,
    toggleLicenseSuspend,
    showToast,
  } = useWedding();

  const [email, setEmail] = useState(state.email);
  const [password, setPassword] = useState(demoModeAllowed && !isLiveSupabase ? "••••••••" : "");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Forgot password
  const [resetEmail, setResetEmail] = useState(state.email);
  const [resetSent, setResetSent] = useState(false);

  // Activate license
  const [licenseCode, setLicenseCode] = useState(demoModeAllowed && !isLiveSupabase ? "NIKAH-DEMO-2027" : "");
  const [licenseError, setLicenseError] = useState<string | null>(null);

  // Onboarding
  const [obCouple, setObCouple] = useState(state.coupleName === "Pasangan" ? "" : state.coupleName);
  const [obEventName, setObEventName] = useState("Akad nikah");
  const [obEventDate, setObEventDate] = useState("");
  const [obDateUnsure, setObDateUnsure] = useState(false);
  const [obTimezone, setObTimezone] = useState("WIB");
  const [obLocation, setObLocation] = useState("");
  const [obCap, setObCap] = useState("");
  const [obGuests, setObGuests] = useState("");

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setAuthError("Email dan kata sandi wajib diisi.");
      return;
    }
    setAuthError(null);

    if (isLiveSupabase) {
      setSubmitting(true);
      try {
        const res = await loginWithSupabase(email.trim(), password);
        if (!res.ok) {
          setAuthError(res.error || "Email atau kata sandi belum sesuai.");
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (demoModeAllowed) {
      loginDemo(email);
    } else {
      setAuthError("Konfigurasi Supabase belum diatur. Hubungi pengelola sistem.");
    }
  };

  if (authMode === "loading") {
    return (
      <div className="min-h-screen bg-[#FAF8F4] text-[#20342F] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <BrandLogo variant="full" className="mx-auto" />
          <p className="text-xs text-[#5B6D68]">Memeriksa sesi dan lisensi...</p>
        </div>
      </div>
    );
  }

  if (authMode === "login") {
    const loginFormContent = (variant: "glass" | "solid") => {
      const isGlass = variant === "glass";
      return (
        <>
          <form onSubmit={handleLoginSubmit} className="space-y-3" noValidate>
            <div>
              <label
                htmlFor={`login-email-${variant}`}
                className={
                  isGlass
                    ? "sr-only"
                    : "block text-xs font-medium text-[#3B4F49] mb-1.5"
                }
              >
                Email
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-[#5B6D68] absolute left-3.5 pointer-events-none" />
                <input
                  id={`login-email-${variant}`}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className={`w-full h-12 pl-10 pr-4 rounded-xl text-[#20342F] placeholder:text-[#788883] border border-[#E6E1D8] text-sm ${
                    isGlass ? "bg-white/95" : "bg-white"
                  }`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor={`login-password-${variant}`}
                className={
                  isGlass
                    ? "sr-only"
                    : "block text-xs font-medium text-[#3B4F49] mb-1.5"
                }
              >
                Kata sandi
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-[#5B6D68] absolute left-3.5 pointer-events-none" />
                <input
                  id={`login-password-${variant}`}
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Kata sandi"
                  className={`w-full h-12 pl-10 pr-12 rounded-xl text-[#20342F] placeholder:text-[#788883] border border-[#E6E1D8] text-sm ${
                    isGlass ? "bg-white/95" : "bg-white"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-[#5B6D68]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {authError && (
              <p role="alert" className="text-xs font-medium text-[#B43C3C] bg-[#FCECEC] px-3 py-2 rounded-lg">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 rounded-xl bg-[#355E52] hover:bg-[#2B4E44] text-white font-semibold text-sm transition-colors shadow-sm disabled:opacity-60"
            >
              {submitting ? "Memeriksa..." : "Masuk →"}
            </button>
          </form>

          <div className="mt-3.5 flex items-center justify-between text-xs text-[#20342F]">
            <button
              type="button"
              onClick={() => {
                setResetSent(false);
                setAuthError(null);
                if (!resetEmail.trim() && email.trim()) {
                  setResetEmail(email.trim());
                }
                setAuthMode("forgot-password");
              }}
              className="underline py-2 font-medium"
            >
              Lupa kata sandi?
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setAuthMode("buyer-help");
              }}
              className="underline py-2 font-medium"
            >
              Bantuan kode lisensi
            </button>
          </div>

          <div className="mt-2 pt-2.5 border-t border-[#20342F]/12">
            <p className="text-[11px] leading-relaxed text-[#465B55] text-center">
              Satu akun untuk berdua · Maksimal dua perangkat aktif
            </p>
          </div>

          {/* Akses Simulasi Demo HANYA tampil jika NEXT_PUBLIC_DEMO_MODE=true */}
          {demoModeAllowed && !isLiveSupabase && (
            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={() => loginDemo(email)}
                className="w-full h-11 rounded-xl bg-[#F2EFE9]/90 hover:bg-white text-[#20342F] border border-[#355E52]/25 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Sparkles className="w-4 h-4 text-[#355E52]" />
                <span>Coba Sesi Demo (Rani & Dimas)</span>
              </button>
              <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setAuthMode("activate")}
                  className="py-2 px-1 rounded-lg bg-white/80 text-[#20342F] border border-[#E6E1D8] hover:bg-white font-medium"
                >
                  Uji Aktivasi
                </button>
                <button
                  type="button"
                  onClick={simulateThirdDeviceLogin}
                  className="py-2 px-1 rounded-lg bg-white/80 text-[#20342F] border border-[#E6E1D8] hover:bg-white font-medium"
                >
                  Uji Slot ke-3
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode("onboarding")}
                  className="py-2 px-1 rounded-lg bg-white/80 text-[#20342F] border border-[#E6E1D8] hover:bg-white font-medium"
                >
                  Uji Onboarding
                </button>
              </div>
            </div>
          )}
        </>
      );
    };

    return (
      <div className="min-h-screen w-full bg-[#FAF8F4] text-[#20342F]">
        {/* TAMPILAN MOBILE (< 1024px): Foto penuh + Wordmark atas + Panel Liquid Glass bawah */}
        <div className="lg:hidden relative w-full min-h-screen overflow-hidden flex flex-col justify-between bg-[#EBDED1]">
          <img
            src="/images/login-couple.jpg"
            alt="Ilustrasi pasangan pengantin adat Jawa"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#FAF8F4]/92 via-[#FAF8F4]/25 to-[#1F2C27]/45"
          />

          <header className="relative z-10 pt-8 sm:pt-12 px-6 text-center">
            <BrandLogo variant="full" className="mx-auto shadow-md" />
            <p className="text-[13px] sm:text-[14px] font-medium text-[#20342F] mt-2.5 drop-shadow-xs">
              Hari istimewa, direncanakan berdua.
            </p>
          </header>

          <section className="relative z-10 px-5 pb-7 pt-4">
            <div className="mx-auto max-w-[390px] liquid-glass rounded-[20px] border border-white/60 p-5 shadow-xl">
              {loginFormContent("glass")}
            </div>
          </section>
        </div>

        {/* TAMPILAN DESKTOP (>= 1024px): Split 2 kolom (Foto Editorial Kiri + Form Bersih Kanan) */}
        <div className="hidden lg:grid lg:grid-cols-12 min-h-screen w-full">
          <div className="lg:col-span-6 xl:col-span-7 relative overflow-hidden bg-[#22302B] flex items-end justify-center p-10">
            <img
              src="/images/login-couple.jpg"
              alt="Ilustrasi pasangan pengantin adat Jawa"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#1A2622]/25 via-[#1A2622]/35 to-[#131C19]/88"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-6 border border-[#F2E7D0]/35"
              style={{ borderRadius: "999px 999px 12px 12px" }}
            />
            <div className="relative z-10 text-center pb-3 px-6 max-w-lg">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#F2E7D0]/90">
                Perencana Pernikahan
              </p>
              <div className="mt-2.5 flex justify-center">
                <BrandLogo
                  variant="header"
                  className="bg-white/95 px-3.5 py-2 rounded-2xl shadow-lg"
                />
              </div>
              <p className="font-serif-display italic text-lg text-white/95 mt-2.5">
                Hari istimewa, direncanakan berdua.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 xl:col-span-5 bg-[#FAF8F4] flex items-center justify-center p-10">
            <div className="w-full max-w-[380px]">
              <div className="flex items-center justify-center mb-4">
                <BrandLogo variant="header" />
              </div>

              <div className="text-center mb-6">
                <h2 className="font-serif-display text-[34px] leading-tight font-semibold text-[#20342F]">
                  Selamat datang
                </h2>
                <p className="text-xs text-[#5B6D68] mt-1">
                  Masuk menggunakan akun yang sudah diaktifkan.
                </p>
              </div>

              {loginFormContent("solid")}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const sessionsToRender = isLiveSupabase ? pendingDeviceSessions : state.sessions;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-5">
      <div className="w-full max-w-[430px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 shadow-sm space-y-5">
        {authMode === "forgot-password" && (
          <>
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] touch-target"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali ke Masuk
            </button>
            <div>
              <h1 className="font-serif-display text-2xl font-semibold">Lupa kata sandi</h1>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                Tautan pemulihan akan dikirim ke email pembelian. Pengaturan ulang kata sandi mencabut seluruh sesi perangkat aktif (L05).
              </p>
            </div>
            {resetSent ? (
              <div className="p-4 rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success)] text-sm space-y-2">
                <p className="font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" /> Tautan pemulihan dikirim
                </p>
                <p>Periksa kotak masuk atau folder spam pada {resetEmail}.</p>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const cleanResetEmail = resetEmail.trim();
                  if (!cleanResetEmail || !cleanResetEmail.includes("@")) {
                    setAuthError("Masukkan email terdaftar yang valid.");
                    return;
                  }
                  setAuthError(null);
                  setSubmitting(true);
                  try {
                    if (isLiveSupabase) {
                      const supabase = createBrowserSupabaseClient();
                      const { error } = await supabase.auth.resetPasswordForEmail(cleanResetEmail, {
                        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
                      });
                      if (error) {
                        const msg = error.message.toLowerCase();
                        setAuthError(
                          msg.includes("rate") || msg.includes("seconds")
                            ? "Terlalu sering meminta tautan. Tunggu sekitar 1 menit lalu coba lagi."
                            : "Gagal mengirim tautan pemulihan. Pastikan email terdaftar dan konfigurasi SMTP aktif."
                        );
                        return;
                      }
                    }
                    setResetSent(true);
                    showToast("Tautan reset kata sandi dikirim");
                  } finally {
                    setSubmitting(false);
                  }
                }}
                className="space-y-4"
              >
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    Email terdaftar
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    placeholder="nama@email.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="w-full h-12 px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                  />
                </div>
                {authError && (
                  <p role="alert" className="text-xs text-[var(--status-danger)] bg-[var(--status-danger-bg)] px-3 py-2 rounded-lg">
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm disabled:opacity-60"
                >
                  {submitting ? "Mengirim tautan..." : "Kirim tautan pemulihan"}
                </button>
              </form>
            )}
          </>
        )}

        {authMode === "buyer-help" && (
          <>
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] touch-target"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali ke Masuk
            </button>
            <div className="flex items-center gap-2.5">
              <HelpCircle className="w-6 h-6 text-[var(--accent-primary)]" />
              <h1 className="font-serif-display text-2xl font-semibold">Bantuan Kode Lisensi</h1>
            </div>
            <div className="space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
              <p>
                Nikah Kit tidak membuka pendaftaran publik. Akses dibuat manual oleh admin setelah verifikasi kode lisensi.
              </p>
              <ol className="list-decimal pl-5 space-y-1.5">
                <li>Buka email dari Nikah Kit untuk menetapkan kata sandi pertamamu.</li>
                <li>Masuk menggunakan email tersebut, lalu masukkan <strong>kode lisensi</strong> dari pesan admin.</li>
                <li>Kamu dan pasangan berbagi 1 akun untuk maksimal 2 perangkat aktif.</li>
              </ol>
              <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] text-xs text-[var(--text-primary)]">
                Email belum masuk atau kendala kode lisensi? Cek folder spam atau hubungi kontak bantuan resmi di{" "}
                <a
                  href="mailto:christoporuschandra72@gmail.com"
                  className="font-semibold underline text-[var(--accent-primary)]"
                >
                  christoporuschandra72@gmail.com
                </a>
                .
              </div>
            </div>
          </>
        )}

        {authMode === "activate" && (
          <>
            <div className="flex items-center justify-between gap-2">
              <BrandLogo variant="header" />
              <button
                type="button"
                onClick={() => setAuthMode("login")}
                className="text-xs text-[var(--text-secondary)] underline py-2"
              >
                Keluar
              </button>
            </div>
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                <KeyRound className="w-3.5 h-3.5" /> Klaim sekali pakai
              </div>
              <h1 className="font-serif-display text-2xl font-semibold pt-1">Aktivasi Lisensi</h1>
              <p className="text-sm text-[var(--text-secondary)]">
                Masukkan kode lisensi yang dikirim admin untuk mengaktifkan akun.
                {demoModeAllowed && !isLiveSupabase && (
                  <> Contoh kode demo: <code className="font-semibold">NIKAH-DEMO-2027</code>.</>
                )}
              </p>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSubmitting(true);
                try {
                  const res = await claimCode(licenseCode);
                  if (!res.ok) {
                    setLicenseError(
                      res.error || "Kode belum bisa digunakan. Periksa kode dan email pembelian."
                    );
                  } else {
                    setLicenseError(null);
                  }
                } finally {
                  setSubmitting(false);
                }
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="license-code" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Kode lisensi
                </label>
                <input
                  id="license-code"
                  type="text"
                  value={licenseCode}
                  onChange={(e) => setLicenseCode(e.target.value.toUpperCase())}
                  placeholder="NK-XXXX-XXXX-XXXX"
                  className="w-full h-12 px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm font-mono tracking-wider"
                />
              </div>
              {licenseError && (
                <p role="alert" className="text-xs text-[var(--status-danger)] bg-[var(--status-danger-bg)] p-3 rounded-xl">
                  {licenseError}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm disabled:opacity-60"
              >
                {submitting ? "Memverifikasi..." : "Aktifkan Planner"}
              </button>
            </form>
            <button
              type="button"
              onClick={() => setAuthMode("buyer-help")}
              className="w-full text-center text-xs text-[var(--text-secondary)] underline py-1"
            >
              Bantuan akun & kode lisensi
            </button>
          </>
        )}

        {authMode === "device-limit" && (
          <>
            <div className="flex items-center gap-2 text-[var(--status-warning)]">
              <Smartphone className="w-5 h-5" />
              <h1 className="font-serif-display text-2xl font-semibold text-[var(--text-primary)]">
                Batas Perangkat Tercapai
              </h1>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              Dua perangkat sudah aktif. Pilih satu untuk dikeluarkan agar perangkat ini dapat masuk (L05).
            </p>
            <div className="space-y-2.5">
              {sessionsToRender.map((sess) => (
                <div
                  key={sess.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                >
                  <div>
                    <div className="text-sm font-semibold">{sess.label}</div>
                    <div className="text-xs text-[var(--text-secondary)]">{sess.lastSeen}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => replaceDeviceSession(sess.id)}
                    className="px-3.5 h-10 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold shrink-0"
                  >
                    Keluarkan & Masuk
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              className="w-full h-11 rounded-xl border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-secondary)]"
            >
              Batalkan
            </button>
          </>
        )}

        {authMode === "onboarding" && (
          <>
            <div className="flex items-center justify-between">
              <h1 className="font-serif-display text-2xl font-semibold">Mulai Planner</h1>
              <button
                type="button"
                onClick={() => setAuthMode("login")}
                className="text-xs text-[var(--text-secondary)] underline"
              >
                Tutup
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Isi detail awal pernikahanmu. Tanggal boleh belum pasti; tugas akan dibuat tanpa tenggat hingga tanggal diisi.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSubmitting(true);
                try {
                  await completeOnboarding({
                    coupleName: obCouple.trim() || "Pasangan",
                    primaryEventName: obEventName.trim() || "Akad nikah",
                    primaryEventDate: obDateUnsure ? "" : obEventDate,
                    timezone: obTimezone,
                    location: obLocation.trim(),
                    budgetCap: Number(obCap) || 0,
                    targetGuestCount: Number(obGuests) || 0,
                  });
                } finally {
                  setSubmitting(false);
                }
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Nama panggilan pasangan
                </label>
                <input
                  type="text"
                  required
                  placeholder="Mis. Rani & Dimas"
                  value={obCouple}
                  onChange={(e) => setObCouple(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Acara utama
                  </label>
                  <input
                    type="text"
                    required
                    value={obEventName}
                    onChange={(e) => setObEventName(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Zona waktu
                  </label>
                  <select
                    value={obTimezone}
                    onChange={(e) => setObTimezone(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                  >
                    <option value="WIB">WIB</option>
                    <option value="WITA">WITA</option>
                    <option value="WIT">WIT</option>
                  </select>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Tanggal acara utama</label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={obDateUnsure}
                      onChange={(e) => setObDateUnsure(e.target.checked)}
                    />
                    Belum pasti
                  </label>
                </div>
                <input
                  type="date"
                  disabled={obDateUnsure}
                  value={obDateUnsure ? "" : obEventDate}
                  onChange={(e) => setObEventDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Lokasi (opsional)</label>
                <input
                  type="text"
                  value={obLocation}
                  onChange={(e) => setObLocation(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Target anggaran (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={obCap}
                    onChange={(e) => setObCap(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Target orang
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={obGuests}
                    onChange={(e) => setObGuests(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm mt-2 disabled:opacity-60"
              >
                {submitting ? "Menyiapkan..." : "Simpan & Masuk ke Beranda"}
              </button>
            </form>
          </>
        )}

        {authMode === "suspended" && (
          <>
            <div className="flex items-center gap-2.5 text-[var(--status-danger)]">
              <AlertTriangle className="w-6 h-6" />
              <h1 className="font-serif-display text-2xl font-semibold text-[var(--text-primary)]">
                Akses Dinonaktifkan
              </h1>
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Lisensi untuk akun ini sedang ditangguhkan sementara (L06). Data pernikahanmu tetap aman dan tidak dihapus. Hubungi admin di{" "}
              <a
                href="mailto:christoporuschandra72@gmail.com"
                className="font-semibold underline text-[var(--accent-primary)]"
              >
                christoporuschandra72@gmail.com
              </a>{" "}
              untuk pemulihan akses.
            </p>
            <div className="space-y-2">
              {demoModeAllowed && !isLiveSupabase && (
                <button
                  type="button"
                  onClick={() => {
                    toggleLicenseSuspend(false);
                    setAuthMode("app");
                  }}
                  className="w-full h-11 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-sm font-semibold"
                >
                  Simulasi Admin: Pulihkan Lisensi
                </button>
              )}
              <button
                type="button"
                onClick={() => setAuthMode("login")}
                className="w-full h-11 rounded-xl border border-[var(--border-subtle)] text-sm text-[var(--text-secondary)]"
              >
                Kembali ke Masuk
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

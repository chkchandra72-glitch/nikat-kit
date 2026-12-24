"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Copy,
  KeyRound,
  LogOut,
  Megaphone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

interface AdminLicenseRow {
  id: string;
  user_id: string;
  order_ref: string;
  email: string;
  status: "available" | "active" | "suspended";
  claimed_at: string | null;
  suspended_reason: string | null;
  created_at: string;
}

interface AdminAnnouncementRow {
  id: string;
  title: string;
  body: string;
  published_at: string;
  is_published: boolean;
}

export default function AdminPage() {
  const configured = isSupabaseConfigured();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // Admin login
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  // Data
  const [licenses, setLicenses] = useState<AdminLicenseRow[]>([]);
  const [announcements, setAnnouncements] = useState<AdminAnnouncementRow[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Create buyer form
  const [buyerEmail, setBuyerEmail] = useState("");
  const [orderRef, setOrderRef] = useState("");
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [generatedEmail, setGeneratedEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Announcement form
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");

  // Suspend modal
  const [suspendTarget, setSuspendTarget] = useState<AdminLicenseRow | null>(null);
  const [suspendReason, setSuspendReason] = useState("");

  const loadAdminData = useCallback(async (fromLoginSubmit = false) => {
    setCheckingAuth(true);
    try {
      const res = await fetch("/api/admin/licenses");
      if (res.status === 403 || res.status === 401) {
        setIsAdmin(false);
        if (fromLoginSubmit) {
          setLoginError(
            "Akun berhasil masuk, tetapi belum terdaftar sebagai Admin di tabel admin_roles atau belum memiliki izin baca tabel. Jalankan 003_fix_grants.sql di Supabase SQL Editor."
          );
        }
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal memuat data admin.");
        return;
      }
      setIsAdmin(true);
      setLicenses(data.licenses ?? []);
      setAnnouncements(data.announcements ?? []);
    } catch {
      setIsAdmin(false);
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    if (!configured) {
      setCheckingAuth(false);
      return;
    }
    loadAdminData();
  }, [configured, loadAdminData]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setLoginError(
          error.message.toLowerCase().includes("email not confirmed")
            ? "Email admin belum dikonfirmasi di Supabase Authentication."
            : "Email atau kata sandi admin tidak valid."
        );
        return;
      }
      await loadAdminData(true);
    } catch {
      setLoginError("Gagal masuk ke sesi admin.");
    }
  };

  const handleAdminLogout = async () => {
    const supabase = createBrowserSupabaseClient();
    await supabase.auth.signOut();
    setIsAdmin(false);
  };

  const handleCreateBuyer = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    setGeneratedCode(null);
    try {
      const res = await fetch("/api/admin/licenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_buyer",
          email: buyerEmail,
          orderRef,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal membuat akses pembeli.");
        return;
      }
      setGeneratedCode(data.oneTimeCode);
      setGeneratedEmail(buyerEmail);
      setStatusMsg(
        data.emailDelivered
          ? "Akun disiapkan & email penetapan kata sandi terkirim. Salin kode di bawah (ditampilkan 1 kali)."
          : "Akun & kode dibuat, namun email gagal terkirim otomatis. Gunakan Kirim Ulang Tautan setelah memeriksa SMTP."
      );
      setBuyerEmail("");
      setOrderRef("");
      await loadAdminData(true);
    } finally {
      setBusy(false);
    }
  };

  const handleAction = async (payload: Record<string, unknown>, successText: string) => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/admin/licenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Operasi gagal.");
        return;
      }
      if (data.oneTimeCode) {
        setGeneratedCode(data.oneTimeCode);
        setGeneratedEmail("penggantian kode");
      }
      setStatusMsg(successText);
      await loadAdminData(true);
    } finally {
      setBusy(false);
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: annTitle, body: annBody, isPublished: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal menerbitkan pengumuman.");
        return;
      }
      setAnnTitle("");
      setAnnBody("");
      setStatusMsg("Pengumuman diterbitkan ke seluruh pengguna.");
      await loadAdminData(true);
    } finally {
      setBusy(false);
    }
  };

  if (!configured) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-3">
          <h1 className="font-serif-display text-2xl font-semibold">Admin Nikah Kit</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Variabel lingkungan Supabase belum dikonfigurasi. Ikuti panduan di <code>SUPABASE_SETUP.md</code> sebelum menggunakan dashboard Admin.
          </p>
        </div>
      </div>
    );
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-6 text-sm text-[var(--text-secondary)]">
        Memeriksa sesi admin...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-5">
        <div className="w-full max-w-[400px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-[var(--accent-primary)]">
            <ShieldCheck className="w-6 h-6" />
            <h1 className="font-serif-display text-2xl font-semibold text-[var(--text-primary)]">
              Masuk Admin
            </h1>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Jalur terpisah khusus pengelola lisensi Nikah Kit. Admin tidak memiliki akses ke isi planner pelanggan.
          </p>
          <form onSubmit={handleAdminLogin} className="space-y-3">
            <input
              type="email"
              required
              placeholder="Email admin"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            <input
              type="password"
              required
              placeholder="Kata sandi"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            {loginError && (
              <p role="alert" className="text-xs text-[var(--status-danger)] bg-[var(--status-danger-bg)] p-2.5 rounded-xl">
                {loginError}
              </p>
            )}
            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
            >
              Masuk ke Panel Admin
            </button>
          </form>
        </div>
      </div>
    );
  }

  const copyMessageTemplate = (code: string) => {
    const appUrl = window.location.origin;
    const text = `Halo, akses Nikah Kit kamu sudah siap. Buka email untuk membuat password, lalu masuk melalui ${appUrl} dan masukkan kode lisensi: ${code}. Kode cukup diklaim sekali. Kamu dan pasangan bisa memakai akun yang sama di dua perangkat. Kalau email belum masuk, cek folder spam atau hubungi christoporuschandra72@gmail.com.`;
    navigator.clipboard.writeText(text);
    setStatusMsg("Template pesan manual beserta kode lisensi disalin ke clipboard.");
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] p-5 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
          <div>
            <h1 className="font-serif-display text-3xl font-semibold">Admin Nikah Kit</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Pengelolaan akses pembeli, kode lisensi satuan, dan pengumuman teks · Tanpa akses isi planner pelanggan (L07)
            </p>
          </div>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="h-10 px-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" /> Keluar
          </button>
        </header>

        {statusMsg && (
          <div className="rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success)] px-4 py-3 text-xs font-medium">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div role="alert" className="rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger)] px-4 py-3 text-xs font-medium">
            {errorMsg}
          </div>
        )}

        {generatedCode && (
          <div className="rounded-2xl border-2 border-[var(--accent-primary)] bg-[var(--bg-surface)] p-5 space-y-3">
            <div className="text-xs font-semibold text-[var(--accent-primary)] uppercase tracking-wider">
              Kode Lisensi Satu Kali ({generatedEmail}) — Salin Sekarang
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <code className="text-2xl font-mono font-bold tracking-wider">{generatedCode}</code>
              <button
                type="button"
                onClick={() => copyMessageTemplate(generatedCode)}
                className="h-10 px-4 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center gap-2"
              >
                <Copy className="w-4 h-4" /> Salin Pesan Manual + Kode
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Buat Akses Pembeli */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[var(--accent-primary)]" />
              <span>Buat Akses Pembeli</span>
            </h2>
            <form onSubmit={handleCreateBuyer} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Email pembeli
                </label>
                <input
                  type="email"
                  required
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  placeholder="pembeli@email.com"
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Referensi pesanan unik
                </label>
                <input
                  type="text"
                  required
                  value={orderRef}
                  onChange={(e) => setOrderRef(e.target.value)}
                  placeholder="Mis. ORD-20261224-001"
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-sm font-semibold disabled:opacity-60"
              >
                {busy ? "Memproses..." : "Buat Akun & Generate Kode"}
              </button>
            </form>
          </section>

          {/* Terbitkan Pengumuman */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[var(--accent-primary)]" />
              <span>Pengumuman Pengguna</span>
            </h2>
            <form onSubmit={handlePublishAnnouncement} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Judul pengumuman"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
              <textarea
                rows={3}
                required
                placeholder="Isi pengumuman teks..."
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                className="w-full p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-sm font-semibold disabled:opacity-60"
              >
                Terbitkan Pengumuman
              </button>
            </form>

            {announcements.length > 0 && (
              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2 max-h-40 overflow-y-auto">
                {announcements.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium">
                      {a.is_published ? "● " : "○ "}
                      {a.title}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/admin/announcements", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: a.id, isPublished: !a.is_published }),
                        });
                        loadAdminData();
                      }}
                      className="text-[var(--accent-primary)] underline shrink-0"
                    >
                      {a.is_published ? "Tarik" : "Terbitkan"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Daftar Lisensi */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Daftar Lisensi ({licenses.length})</h2>
            <button
              type="button"
              onClick={() => loadAdminData(false)}
              className="text-xs text-[var(--accent-primary)] flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Muat ulang
            </button>
          </div>

          <div className="space-y-2.5">
            {licenses.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">Belum ada lisensi pembeli.</p>
            ) : (
              licenses.map((lic) => (
                <div
                  key={lic.id}
                  className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{lic.email}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          lic.status === "active"
                            ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                            : lic.status === "suspended"
                            ? "bg-[var(--status-danger-bg)] text-[var(--status-danger)]"
                            : "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                        }`}
                      >
                        {lic.status}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Ref: <code>{lic.order_ref}</code>
                      {lic.suspended_reason ? ` · Alasan: ${lic.suspended_reason}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleAction(
                          { action: "resend_access", licenseId: lic.id },
                          `Tautan kata sandi dikirim ulang ke ${lic.email}`
                        )
                      }
                      className="px-3 h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium"
                    >
                      Kirim Ulang Tautan
                    </button>

                    {lic.status === "available" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          handleAction(
                            { action: "rotate_code", licenseId: lic.id },
                            "Kode baru dibuat. Kode lama langsung gugur."
                          )
                        }
                        className="px-3 h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium flex items-center gap-1"
                      >
                        <KeyRound className="w-3.5 h-3.5" /> Ganti Kode
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setSuspendTarget(lic);
                        setSuspendReason("");
                      }}
                      className={`px-3 h-9 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                        lic.status === "suspended"
                          ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                          : "bg-[var(--status-danger-bg)] text-[var(--status-danger)]"
                      }`}
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      {lic.status === "suspended" ? "Pulihkan" : "Tangguhkan"}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Modal Konfirmasi Suspend / Restore dengan Alasan Wajib */}
        {suspendTarget && (
          <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-subtle)] p-5 space-y-4">
              <h3 className="font-serif-display text-xl font-semibold">
                {suspendTarget.status === "suspended" ? "Pulihkan Lisensi" : "Tangguhkan Lisensi"}
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Akun: <strong>{suspendTarget.email}</strong> ({suspendTarget.order_ref})
              </p>
              <input
                type="text"
                required
                placeholder="Alasan aksi (wajib untuk log audit L06)"
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSuspendTarget(null)}
                  className="px-4 h-10 rounded-xl border border-[var(--border-subtle)] text-xs font-medium"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={suspendReason.trim().length < 3 || busy}
                  onClick={async () => {
                    const action =
                      suspendTarget.status === "suspended" ? "restore" : "suspend";
                    await handleAction(
                      {
                        action,
                        licenseId: suspendTarget.id,
                        reason: suspendReason.trim(),
                      },
                      action === "suspend" ? "Lisensi ditangguhkan." : "Lisensi dipulihkan."
                    );
                    setSuspendTarget(null);
                  }}
                  className="px-4 h-10 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold disabled:opacity-50"
                >
                  Konfirmasi
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

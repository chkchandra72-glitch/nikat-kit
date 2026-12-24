"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Lock } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError("Kata sandi minimal 8 karakter.");
      return;
    }
    if (password !== confirm) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }
    if (!isSupabaseConfigured()) {
      setError("Supabase belum dikonfigurasi.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError(updateErr.message);
        setLoading(false);
        return;
      }

      // L05: Cabut seluruh sesi perangkat lama saat password diubah/direset
      await fetch("/api/auth/revoke-all-sessions", { method: "POST" });
      await fetch("/api/auth/session", { method: "POST", body: JSON.stringify({}) });

      setDone(true);
      setTimeout(() => router.push("/"), 1500);
    } catch {
      setError("Gagal memperbarui kata sandi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-5">
      <div className="w-full max-w-[420px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-4">
        <h1 className="font-serif-display text-2xl font-semibold">Tetapkan Kata Sandi</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Buat kata sandi pribadi untuk akunmu. Mengubah kata sandi akan mengeluarkan sesi perangkat lain yang aktif.
        </p>

        {done ? (
          <div className="p-4 rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success)] text-sm flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>Kata sandi tersimpan. Mengarahkan ke aplikasi...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5" />
              <input
                type={show ? "text" : "password"}
                required
                minLength={8}
                placeholder="Kata sandi baru (min. 8 karakter)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-12 pl-10 pr-12 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                aria-label="Tampilkan kata sandi"
                className="absolute right-1 w-10 h-10 flex items-center justify-center text-[var(--text-secondary)]"
              >
                {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <input
              type={show ? "text" : "password"}
              required
              minLength={8}
              placeholder="Ulangi kata sandi"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full h-12 px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            {error && (
              <p role="alert" className="text-xs text-[var(--status-danger)] bg-[var(--status-danger-bg)] p-3 rounded-xl">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm disabled:opacity-60"
            >
              {loading ? "Menyimpan..." : "Simpan Kata Sandi"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

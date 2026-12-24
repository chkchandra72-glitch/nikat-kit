"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  Download,
  FileText,
  Gift,
  Image as ImageIcon,
  LogOut,
  Megaphone,
  Palette,
  Plus,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Store,
  WifiOff,
} from "lucide-react";
import { downloadFullArchiveZip } from "@/lib/export-utils";
import { formatTanggalID } from "@/lib/format";
import { ThemeName } from "@/lib/types";
import { MoodboardScreen } from "./MoodboardScreen";
import { ModalDialog } from "./PersiapanScreen";
import { CatatanScreen, SeserahanScreen } from "./SecondaryModules";
import { VendorScreen } from "./VendorScreen";
import { useWedding } from "./WeddingContext";

export function LainnyaScreen() {
  const {
    state,
    isLiveSupabase,
    demoModeAllowed,
    subView,
    setSubView,
    setTheme,
    updateHeroCustomization,
    updateEventDate,
    addEvent,
    setSimulatedToday,
    toggleLicenseSuspend,
    publishAdminAnnouncement,
    logout,
    resetDemoData,
    isOfflineSim,
    setIsOfflineSim,
    showToast,
  } = useWedding();

  // Zip export state
  const [zipBusy, setZipBusy] = useState(false);
  const [zipFailedImages, setZipFailedImages] = useState<string[]>([]);

  // Event add modal
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [evName, setEvName] = useState("");
  const [evDate, setEvDate] = useState("");
  const [evTime, setEvTime] = useState("10:00");
  const [evLoc, setEvLoc] = useState("");

  // Admin sim announcement
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");

  if (subView === "vendor") return <VendorScreen />;
  if (subView === "moodboard") return <MoodboardScreen />;
  if (subView === "seserahan") return <SeserahanScreen />;
  if (subView === "catatan") return <CatatanScreen />;

  if (subView === "tema") {
    const themes: { id: ThemeName; name: string; desc: string; bg: string; accent: string; text: string }[] = [
      {
        id: "ivory-sage",
        name: "Ivory Sage",
        desc: "Latar gading hangat dengan aksen hijau sage (default).",
        bg: "#FAF8F4",
        accent: "#355E52",
        text: "#20342F",
      },
      {
        id: "rose",
        name: "Rose",
        desc: "Nuansa mawar lembut yang romantis dan tetap terbaca jelas.",
        bg: "#FCF7F7",
        accent: "#8C4A58",
        text: "#3A2429",
      },
      {
        id: "midnight",
        name: "Midnight",
        desc: "Mode gelap tenang untuk dipakai malam hari.",
        bg: "#121817",
        accent: "#6FA896",
        text: "#F2F5F3",
      },
    ];
    return (
      <div className="space-y-4">
        <SubHeader title="Tema Aplikasi" onBack={() => setSubView("main")} />
        <p className="text-xs text-[var(--text-secondary)]">
          Pilihan tema tersimpan per akun dan mempertahankan keterbacaan angka maupun status.
        </p>
        <div className="space-y-3">
          {themes.map((t) => {
            const active = state.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={`w-full text-left rounded-2xl border p-4 flex items-center justify-between gap-3 transition-colors ${
                  active
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]/35"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-xl border border-black/10 flex items-center justify-center shrink-0"
                    style={{ backgroundColor: t.bg }}
                  >
                    <span
                      className="w-5 h-5 rounded-full"
                      style={{ backgroundColor: t.accent }}
                    />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{t.name}</div>
                    <div className="text-xs text-[var(--text-secondary)]">{t.desc}</div>
                  </div>
                </div>
                {active && (
                  <span className="text-xs font-semibold text-[var(--accent-primary)] shrink-0">
                    Aktif
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <h2 className="text-sm font-semibold">Warna kartu nama pengantin di Beranda</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Pilih warna lembut atau warna bebas untuk kartu nama pasangan di halaman Beranda.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {["#E2EBE3", "#EFEAE0", "#F2DFE3", "#DFEAEF", "#EFE5D4", "#28473E", "#5A2E38"].map(
              (hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Pilih warna kartu ${hex}`}
                  onClick={() => updateHeroCustomization({ heroBgColor: hex })}
                  className={`w-9 h-9 rounded-full border-2 transition-transform ${
                    state.heroBgColor.toLowerCase() === hex.toLowerCase()
                      ? "border-[var(--accent-primary)] scale-110"
                      : "border-black/10"
                  }`}
                  style={{ backgroundColor: hex }}
                />
              )
            )}
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] ml-1 cursor-pointer">
              <span>Warna bebas</span>
              <input
                type="color"
                aria-label="Pilih warna kustom kartu Beranda"
                value={state.heroBgColor}
                onChange={(e) => updateHeroCustomization({ heroBgColor: e.target.value })}
                className="w-8 h-8 rounded-lg border border-[var(--border-subtle)] cursor-pointer bg-transparent"
              />
            </label>
          </div>
        </section>
      </div>
    );
  }

  if (subView === "acara") {
    return (
      <div className="space-y-4">
        <SubHeader title="Kelola Acara" onBack={() => setSubView("main")} />
        <p className="text-xs text-[var(--text-secondary)]">
          Mengubah tanggal acara akan otomatis menggeser tugas template yang belum selesai & belum diubah manual (F03, U05).
        </p>
        <div className="space-y-3">
          {state.events.map((ev) => (
            <div
              key={ev.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">
                  {ev.name}
                  {ev.id === state.primaryEventId && (
                    <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                      Acara Utama
                    </span>
                  )}
                </h2>
                <span className="text-xs text-[var(--text-secondary)]">{ev.timezone}</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">{ev.location || "Lokasi belum diisi"}</p>
              <div className="flex items-center gap-2">
                <label className="text-xs text-[var(--text-secondary)] shrink-0">Tanggal:</label>
                <input
                  type="date"
                  value={ev.date}
                  onChange={(e) => updateEventDate(ev.id, e.target.value)}
                  className="flex-1 h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs"
                />
              </div>
            </div>
          ))}
        </div>

        {demoModeAllowed && !isLiveSupabase && (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2">
            <label className="block text-xs font-semibold">
              Tanggal Hari Ini (Simulasi Uji Countdown & Pengingat)
            </label>
            <input
              type="date"
              value={state.simulatedToday}
              onChange={(e) => setSimulatedToday(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs"
            />
            <p className="text-[11px] text-[var(--text-secondary)]">
              Coba majukan tanggal melewati 20 Juni 2027 untuk menguji status &ldquo;Selesai&rdquo; tanpa angka negatif serta akses arsip pasca-acara (U04).
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowAddEvent(true)}
          className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah acara lain</span>
        </button>

        {showAddEvent && (
          <ModalDialog title="Tambah Acara" onClose={() => setShowAddEvent(false)}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!evName.trim()) return;
                addEvent({
                  name: evName.trim(),
                  date: evDate,
                  time: evTime,
                  timezone: "WIB",
                  location: evLoc.trim() || "Lokasi menyusul",
                });
                setEvName("");
                setEvDate("");
                setEvLoc("");
                setShowAddEvent(false);
              }}
              className="space-y-3"
            >
              <input
                type="text"
                required
                placeholder="Nama acara (mis. Lamaran / Unduh Mantu)"
                value={evName}
                onChange={(e) => setEvName(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="date"
                  value={evDate}
                  onChange={(e) => setEvDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
                <input
                  type="time"
                  value={evTime}
                  onChange={(e) => setEvTime(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
              <input
                type="text"
                placeholder="Lokasi"
                value={evLoc}
                onChange={(e) => setEvLoc(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
              >
                Simpan acara
              </button>
            </form>
          </ModalDialog>
        )}
      </div>
    );
  }

  if (subView === "perangkat") {
    const handleZipDownload = async () => {
      setZipBusy(true);
      try {
        const res = await downloadFullArchiveZip(state);
        setZipFailedImages(res.failedImages);
        showToast(
          res.ok
            ? "Arsip ZIP lengkap berhasil diunduh"
            : "Arsip ZIP diunduh dengan beberapa gambar gagal"
        );
      } finally {
        setZipBusy(false);
      }
    };

    return (
      <div className="space-y-4">
        <SubHeader title="Perangkat & Ekspor Data" onBack={() => setSubView("main")} />

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Perangkat aktif (maks. 2 slot)</h2>
            <span className="text-xs font-semibold text-[var(--accent-primary)] tabular-nums">
              {state.sessions.length} / 2
            </span>
          </div>
          <ul className="divide-y divide-[var(--border-subtle)]">
            {state.sessions.map((s) => (
              <li key={s.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-semibold text-sm">{s.label}</p>
                  <p className="text-[var(--text-secondary)]">{s.lastSeen}</p>
                </div>
                {s.current && (
                  <span className="px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold">
                    Perangkat ini
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <h2 className="text-sm font-semibold">Unduh semua data (.ZIP)</h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Berisi buku kerja XLSX lengkap (profil acara, tugas, dokumen, estimasi A/B, vendor, pembayaran, tabungan, tamu, seserahan, rundown, catatan, indeks moodboard) dan folder gambar moodboard. Tanpa password, token, atau kode lisensi.
          </p>
          {zipFailedImages.length > 0 && (
            <div className="p-3 rounded-xl bg-[var(--status-warning-bg)] text-[var(--status-warning)] text-xs">
              Gambar gagal diunduh: {zipFailedImages.join(", ")}. Coba ulangi unduhan.
            </div>
          )}
          <button
            type="button"
            disabled={zipBusy}
            onClick={handleZipDownload}
            className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span>{zipBusy ? "Menyiapkan arsip..." : "Unduh Semua Data (.ZIP)"}</span>
          </button>
        </section>
      </div>
    );
  }

  if (subView === "admin-sim") {
    return (
      <div className="space-y-4">
        <SubHeader title="Simulasi Panel Admin" onBack={() => setSubView("main")} />
        <div className="rounded-xl bg-[var(--status-warning-bg)] text-[var(--status-warning)] p-3.5 text-xs leading-relaxed">
          <strong>Batas Privasi PRD (L07):</strong> Di produksi, jalur <code>/admin</code> terpisah sepenuhnya. Admin hanya mengelola akun pembeli, kode lisensi satuan, dan pengumuman teks—<strong>tidak dapat membuka isi tamu, foto, anggaran, atau catatan</strong>.
        </div>

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <h2 className="text-sm font-semibold">Status Lisensi Pelanggan</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Status saat ini: <strong>{state.licenseStatus}</strong> · Referensi Lisensi: <code>NK-2026-001</code>
          </p>
          <button
            type="button"
            onClick={() => toggleLicenseSuspend(state.licenseStatus === "active")}
            className="w-full h-11 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--bg-subtle)]"
          >
            {state.licenseStatus === "active"
              ? "Simulasi Tangguhkan Lisensi (L06)"
              : "Pulihkan Lisensi"}
          </button>
        </section>

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>Terbitkan Pengumuman Teks</span>
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!annTitle.trim() || !annBody.trim()) return;
              publishAdminAnnouncement(annTitle.trim(), annBody.trim());
              setAnnTitle("");
              setAnnBody("");
            }}
            className="space-y-2.5"
          >
            <input
              type="text"
              required
              placeholder="Judul pengumuman"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            <textarea
              rows={2}
              required
              placeholder="Isi pengumuman teks"
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              className="w-full p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
            >
              Terbitkan ke Beranda
            </button>
          </form>
        </section>
      </div>
    );
  }

  // Hub Utama "Lainnya"
  const menuItems: {
    id: Parameters<typeof setSubView>[0];
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "vendor", title: "Vendor saya", desc: `${state.vendors.filter((v) => !v.archived).length} vendor aktif`, icon: Store },
    { id: "seserahan", title: "Seserahan", desc: `${state.gifts.length} barang tercatat`, icon: Gift },
    { id: "moodboard", title: "Moodboard", desc: `${state.inspirations.length} inspirasi tersimpan`, icon: ImageIcon },
    { id: "catatan", title: "Catatan diskusi", desc: `${state.notes.length} catatan`, icon: FileText },
    { id: "acara", title: "Kelola acara & tanggal", desc: `${state.events.length} acara · Utama: ${formatTanggalID(state.events[0]?.date ?? "")}`, icon: Calendar },
    { id: "tema", title: "Tema aplikasi", desc: state.theme === "ivory-sage" ? "Ivory Sage" : state.theme === "rose" ? "Rose" : "Midnight", icon: Palette },
    { id: "perangkat", title: "Perangkat & unduh ZIP", desc: `${state.sessions.length} dari 2 slot aktif`, icon: Smartphone },
    ...(demoModeAllowed && !isLiveSupabase
      ? [{ id: "admin-sim" as const, title: "Simulasi panel admin", desc: "Uji suspensi & pengumuman (demo)", icon: ShieldCheck }]
      : []),
  ];

  return (
    <div className="space-y-4">
      <h1 className="font-serif-display text-[30px] leading-tight font-semibold">
        Lainnya
      </h1>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)] overflow-hidden">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubView(item.id)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-canvas)] transition-colors touch-target"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[var(--bg-subtle)] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-[var(--accent-primary)]" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{item.title}</div>
                  <div className="text-xs text-[var(--text-secondary)] truncate">{item.desc}</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
            </button>
          );
        })}
      </div>

      {/* Aksi Simulasi & Keluar di Mobile */}
      {demoModeAllowed && !isLiveSupabase && (
        <div className="grid grid-cols-2 gap-2.5 lg:hidden">
          <button
            type="button"
            onClick={() => setIsOfflineSim(!isOfflineSim)}
            className="h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium flex items-center justify-center gap-1.5"
          >
            <WifiOff className="w-4 h-4" />
            <span>{isOfflineSim ? "Mode Online" : "Uji Offline"}</span>
          </button>
          <button
            type="button"
            onClick={resetDemoData}
            className="h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Demo</span>
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => logout()}
        className="w-full h-12 rounded-xl border border-[var(--status-danger)]/35 text-[var(--status-danger)] bg-[var(--status-danger-bg)]/40 font-semibold text-sm flex items-center justify-center gap-2 lg:hidden"
      >
        <LogOut className="w-4 h-4" />
        <span>Keluar</span>
      </button>
    </div>
  );
}

export function SubHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onBack}
        aria-label="Kembali ke menu Lainnya"
        className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-[var(--bg-subtle)] -ml-2"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>
      <h1 className="font-serif-display text-[28px] leading-tight font-semibold">
        {title}
      </h1>
    </div>
  );
}

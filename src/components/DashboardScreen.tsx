"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  Check,
  ChevronRight,
  Image as ImageIcon,
  Megaphone,
  Palette,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  calculateFinancialSummary,
  computeInAppReminders,
  getTaskStats,
} from "@/lib/calculations";
import {
  formatRupiah,
  formatTanggalID,
  formatTanggalLengkapID,
  getCountdownLabel,
  isDarkHexColor,
} from "@/lib/format";
import { compressImageAndStripExif } from "@/lib/image-utils";
import { HeroMotif } from "@/lib/types";
import { BrandLogo } from "./BrandLogo";
import { ModalDialog } from "./PersiapanScreen";
import { useWedding } from "./WeddingContext";

const HERO_COLOR_PRESETS: { label: string; hex: string }[] = [
  { label: "Sage Lembut", hex: "#E2EBE3" },
  { label: "Ivory Hangat", hex: "#EFEAE0" },
  { label: "Mawar Blush", hex: "#F2DFE3" },
  { label: "Biru Kabut", hex: "#DFEAEF" },
  { label: "Emas Pasir", hex: "#EFE5D4" },
  { label: "Zamrud Gelap", hex: "#28473E" },
  { label: "Burgundy", hex: "#5A2E38" },
  { label: "Malam Tenang", hex: "#1F2B28" },
];

export function DashboardScreen() {
  const {
    state,
    isLiveSupabase,
    demoModeAllowed,
    toggleTask,
    dismissAnnouncement,
    navigateToPersiapan,
    navigateToKeuangan,
    setActiveTab,
    navigateToLainnyaSub,
    updateHeroCustomization,
    updateHeroImage,
    setShowGuideModal,
  } = useWedding();

  const [showNotifDrawer, setShowNotifDrawer] = useState(false);
  const [showHeroEditModal, setShowHeroEditModal] = useState(false);
  const [heroImgBusy, setHeroImgBusy] = useState(false);
  const [heroImgErr, setHeroImgErr] = useState<string | null>(null);

  // Local draft states for hero banner customization modal
  const [draftName, setDraftName] = useState(state.coupleName);
  const [draftColor, setDraftColor] = useState(state.heroBgColor);
  const [draftMotif, setDraftMotif] = useState<HeroMotif>(state.heroMotif);

  const primaryEvent =
    state.events.find((e) => e.id === state.primaryEventId) ?? state.events[0];
  const countdown = getCountdownLabel(state.simulatedToday, primaryEvent?.date ?? "");

  const fin = calculateFinancialSummary(state);
  const taskStats = getTaskStats(state.tasks, "all");
  const reminders = computeInAppReminders(state);

  const nearestTasks = state.tasks
    .filter((t) => !t.completed)
    .sort((a, b) => (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31"))
    .slice(0, 3);

  const nextInstallment = state.installments
    .filter((i) => i.amount - i.paidAmount > 0)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

  // Ringkasan tamu acara resepsi (atau acara utama jika resepsi belum ada)
  const resepsiEvent =
    state.events.find((e) => e.name.toLowerCase().includes("resepsi")) ?? primaryEvent;
  const guestInvCount = state.guests.filter((g) =>
    g.events.some((ev) => ev.eventId === resepsiEvent?.id)
  ).length;
  const guestPaxCount = state.guests.reduce((sum, g) => {
    const match = g.events.find((ev) => ev.eventId === resepsiEvent?.id);
    return sum + (match ? match.pax : 0);
  }, 0);

  const activeAnnouncement = state.announcements.find((a) => !a.dismissed);

  const budgetProgressPct =
    fin.pagu > 0 ? Math.min(100, Math.round((fin.projectedTotal / fin.pagu) * 100)) : 0;

  const hasHeroImage = Boolean(state.heroImageUrl);
  const isDarkHero = hasHeroImage || isDarkHexColor(state.heroBgColor);
  const heroTextClass = isDarkHero ? "text-[#FAF8F4]" : "text-[#20342F]";
  const heroSubTextClass = isDarkHero ? "text-[#FAF8F4]/85" : "text-[#3B4F49]";

  const openHeroEdit = () => {
    setDraftName(state.coupleName);
    setDraftColor(state.heroBgColor);
    setDraftMotif(state.heroMotif);
    setHeroImgErr(null);
    setShowHeroEditModal(true);
  };

  const handleHeroImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setHeroImgErr(null);
    setHeroImgBusy(true);
    try {
      const compressed = await compressImageAndStripExif(file, 500 * 1024);
      const previewUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.readAsDataURL(compressed.blob);
      });
      const res = await updateHeroImage(compressed.blob, previewUrl);
      if (!res.ok) {
        setHeroImgErr(res.error || "Gagal menyimpan foto latar kartu.");
      }
    } catch (err) {
      setHeroImgErr(
        err instanceof Error ? err.message : "Gagal memproses foto latar kartu."
      );
    } finally {
      setHeroImgBusy(false);
    }
  };

  const handleHeroImageRemove = async () => {
    setHeroImgErr(null);
    setHeroImgBusy(true);
    const res = await updateHeroImage(null);
    setHeroImgBusy(false);
    if (!res.ok) {
      setHeroImgErr(res.error || "Gagal menghapus foto latar kartu.");
    }
  };

  const handleSaveHero = (e: React.FormEvent) => {
    e.preventDefault();
    updateHeroCustomization({
      coupleName: draftName.trim() || state.coupleName,
      heroBgColor: draftColor,
      heroMotif: draftMotif,
    });
    setShowHeroEditModal(false);
  };

  return (
    <div className="space-y-4">
      {/* Header: Logo NikahKit + Tanggal Demo + Lonceng Pengingat + Avatar */}
      <header className="flex items-center justify-between gap-2">
        <BrandLogo variant="header" />
        <div className="flex items-center gap-1.5 shrink-0">
          {demoModeAllowed && !isLiveSupabase && (
            <span className="text-xs text-[var(--text-secondary)] mr-1 hidden sm:inline">
              Demo · {formatTanggalID(state.simulatedToday)}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            aria-label="Buka panduan penggunaan NikahKit"
            title="Panduan penggunaan"
            className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-[var(--bg-subtle)] transition-colors text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <BookOpen className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setShowNotifDrawer(true)}
            aria-label={`Buka pengingat dan pengumuman (${reminders.length})`}
            className="relative w-11 h-11 rounded-full flex items-center justify-center hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <Bell className="w-5 h-5" />
            {reminders.length > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-[10px] font-bold flex items-center justify-center tabular-nums">
                {reminders.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => navigateToLainnyaSub("acara")}
            aria-label="Profil pernikahan dan foto pasangan"
            title="Profil & Acara Pernikahan"
            className="w-9 h-9 rounded-full overflow-hidden border border-[var(--border-subtle)] bg-[var(--accent-soft)] flex items-center justify-center shrink-0"
          >
            <img
              src={state.profileImageUrl || "/images/login-couple.jpg"}
              alt={state.coupleName}
              className="w-full h-full object-cover"
            />
          </button>
        </div>
      </header>

      {/* Kartu Hero Nama Pengantin & Hitung Mundur yang Dapat Dikustomisasi (F01, F02, F16) */}
      <section
        style={hasHeroImage ? undefined : { backgroundColor: state.heroBgColor }}
        className={`relative overflow-hidden rounded-[20px] px-5 py-5 sm:px-6 sm:py-6 border border-black/5 transition-colors ${heroTextClass}`}
      >
        {/* Foto Latar Kustom (opsional) + Scrim Kontras */}
        {hasHeroImage && (
          <>
            <img
              src={state.heroImageUrl}
              alt={`Latar pernikahan ${state.coupleName}`}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#17231F]/80 via-[#17231F]/55 to-[#17231F]/30"
            />
          </>
        )}

        {/* Ilustrasi Motif Botani di Sudut Kanan saat memakai latar warna polos */}
        {!hasHeroImage && state.heroMotif !== "none" && (
          <HeroBotanicalIllustration motif={state.heroMotif} isDark={isDarkHero} />
        )}

        {/* Tombol Kustomisasi Foto, Warna & Nama */}
        <button
          type="button"
          onClick={openHeroEdit}
          aria-label="Ubah foto, warna, dan nama pengantin"
          title="Sesuaikan foto latar, warna kartu & nama pengantin"
          className={`absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-2.5 h-9 rounded-full text-[11px] font-medium backdrop-blur-sm transition-colors ${
            isDarkHero
              ? "bg-black/30 hover:bg-black/45 text-white border border-white/20"
              : "bg-white/75 hover:bg-white/95 text-[#20342F]"
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Atur kartu</span>
        </button>

        <div className="relative z-10 pr-24 sm:pr-28">
          <div className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${heroSubTextClass}`}>
            {primaryEvent?.name ?? "ACARA UTAMA"} · {countdown.label.toUpperCase()}
          </div>

          <h1 className="font-serif-display text-[32px] sm:text-[36px] leading-[1.15] font-semibold mt-1.5">
            {state.coupleName}
          </h1>

          <div className="mt-2">
            {primaryEvent?.date ? (
              <button
                type="button"
                onClick={() => navigateToLainnyaSub("acara")}
                className={`text-left text-sm font-medium hover:underline ${heroSubTextClass}`}
              >
                {formatTanggalLengkapID(primaryEvent.date)}
                {primaryEvent.location ? ` · ${primaryEvent.location}` : ""}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateToLainnyaSub("acara")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
                  isDarkHero
                    ? "bg-white/20 text-white"
                    : "bg-white/80 text-[#20342F]"
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                Atur tanggal & lokasi acara
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Pengumuman Admin jika aktif (L07) */}
      {activeAnnouncement && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--accent-soft)]/50 p-3.5 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Megaphone className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-semibold text-[var(--text-primary)]">{activeAnnouncement.title}</p>
              <p className="text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                {activeAnnouncement.body}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => dismissAnnouncement(activeAnnouncement.id)}
            aria-label="Tutup pengumuman"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pintasan Panduan Cepat untuk Akun Baru (saat belum ada progres/pos anggaran) */}
      {state.budgetItems.length === 0 && taskStats.completed === 0 && (
        <div className="rounded-2xl border border-[var(--accent-primary)]/25 bg-[var(--bg-surface)] p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4 text-[var(--accent-primary)]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Baru mulai merencanakan?
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Ikuti panduan 5 langkah cara pakai NikahKit.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            className="shrink-0 px-3 h-9 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
          >
            Lihat panduan
          </button>
        </div>
      )}

      {/* Grid 2 kolom di Desktop, 1 kolom di Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Kartu Anggaran (F01, F04) */}
        <button
          type="button"
          onClick={() => navigateToKeuangan("anggaran")}
          className="w-full text-left rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 hover:border-[var(--accent-primary)]/40 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Anggaran (Plan {state.activePlan})
            </span>
            <ChevronRight className="w-4 h-4 text-[var(--text-secondary)]" />
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">
            {formatRupiah(fin.pagu)}
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden mt-3">
            <div
              className={`h-full rounded-full transition-all ${
                fin.isOverBudget ? "bg-[var(--status-danger)]" : "bg-[var(--accent-primary)]"
              }`}
              style={{ width: `${budgetProgressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] mt-2 tabular-nums">
            <span>Proyeksi {formatRupiah(fin.projectedTotal)}</span>
            <span>Sisa tagihan {formatRupiah(fin.remainingBill)}</span>
          </div>
        </button>

        {/* Kartu Persiapan (F01, F03) */}
        <button
          type="button"
          onClick={() => navigateToPersiapan("checklist")}
          className="w-full text-left rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 hover:border-[var(--accent-primary)]/40 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Persiapan</span>
            <ChevronRight className="w-4 h-4 text-[var(--text-secondary)]" />
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-lg font-semibold tabular-nums">
              {taskStats.completed} dari {taskStats.total}
            </span>
            <span className="text-lg font-bold tabular-nums text-[var(--accent-primary)]">
              {taskStats.percent}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden mt-3">
            <div
              className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
              style={{ width: `${taskStats.percent}%` }}
            />
          </div>
          <div className="text-xs text-[var(--text-secondary)] mt-2">
            Ketuk untuk membuka checklist & dokumen
          </div>
        </button>
      </div>

      {/* Kartu Pembayaran Berikutnya + CTA Utama (F01, F08) */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Pembayaran berikutnya
            </span>
            {nextInstallment ? (
              <>
                <p className="text-sm font-semibold mt-0.5">{nextInstallment.title}</p>
                <p className="text-xs text-[var(--text-secondary)] tabular-nums mt-0.5">
                  Jatuh tempo {formatTanggalID(nextInstallment.dueDate)} · Sisa{" "}
                  <strong className="text-[var(--text-primary)]">
                    {formatRupiah(nextInstallment.amount - nextInstallment.paidAmount)}
                  </strong>
                </p>
              </>
            ) : (
              <p className="text-sm text-[var(--text-secondary)] mt-0.5">
                Semua jadwal tagihan sudah lunas.
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigateToKeuangan("bayar")}
          className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-95 transition-opacity"
        >
          <span>Lihat tagihan</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* Grid 2 kolom bawah di Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Tiga Tugas Terdekat (F01) */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold">Tugas terdekat</h2>
            <button
              type="button"
              onClick={() => navigateToPersiapan("checklist")}
              className="text-xs font-medium text-[var(--accent-primary)] py-1 px-2"
            >
              Semua
            </button>
          </div>
          {nearestTasks.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)] py-3">
              Semua tugas sudah selesai. Tambahkan tugas baru di menu Persiapan.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {nearestTasks.map((task) => (
                <li key={task.id} className="py-1.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    aria-label={`Tandai selesai: ${task.title}`}
                    className="flex items-center gap-3 text-left py-1.5 flex-1 min-w-0 touch-target"
                  >
                    <span className="w-5 h-5 rounded-full border-2 border-[var(--text-secondary)]/50 flex items-center justify-center shrink-0">
                      {task.completed && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{task.title}</p>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {task.dueDate ? formatTanggalID(task.dueDate) : "Tanpa tenggat"}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToPersiapan("checklist")}
                    aria-label={`Buka detail ${task.title}`}
                    className="w-11 h-11 flex items-center justify-center text-[var(--text-secondary)] shrink-0"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Ringkasan Tamu & Pengingat */}
        <section className="flex flex-col justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab("tamu")}
            className="w-full text-left rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-center justify-between gap-3 hover:border-[var(--accent-primary)]/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--bg-subtle)] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5 text-[var(--accent-primary)]" />
              </div>
              <div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Tamu {resepsiEvent?.name.toLowerCase() ?? "acara"}
                </div>
                <div className="text-sm font-semibold tabular-nums mt-0.5">
                  {guestInvCount} undangan · {guestPaxCount} orang
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
          </button>

          {/* Ringkasan Pengingat Mendesak (F24) */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Pusat pengingat (H-7 s.d. terlambat)
              </span>
              <button
                type="button"
                onClick={() => setShowNotifDrawer(true)}
                className="text-xs font-semibold text-[var(--accent-primary)]"
              >
                Buka ({reminders.length})
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-1.5">
              {reminders.length > 0
                ? `${reminders[0].title} (${formatTanggalID(reminders[0].dueDate)})`
                : "Tidak ada tugas atau tagihan mendesak dalam 7 hari ke depan."}
            </p>
          </div>
        </section>
      </div>

      {/* Modal Kustomisasi Kartu Nama Pengantin, Foto Latar & Warna */}
      {showHeroEditModal && (
        <ModalDialog
          title="Personaliasi Kartu Beranda"
          onClose={() => setShowHeroEditModal(false)}
        >
          <form onSubmit={handleSaveHero} className="space-y-4">
            {/* Pratinjau Langsung */}
            <div
              style={hasHeroImage ? undefined : { backgroundColor: draftColor }}
              className={`relative overflow-hidden rounded-2xl p-4 border border-black/10 ${
                hasHeroImage || isDarkHexColor(draftColor) ? "text-[#FAF8F4]" : "text-[#20342F]"
              }`}
            >
              {hasHeroImage && (
                <>
                  <img
                    src={state.heroImageUrl}
                    alt="Pratinjau latar kartu"
                    className="absolute inset-0 w-full h-full object-cover object-center"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-r from-[#17231F]/80 via-[#17231F]/55 to-[#17231F]/30"
                  />
                </>
              )}
              {!hasHeroImage && draftMotif !== "none" && (
                <HeroBotanicalIllustration
                  motif={draftMotif}
                  isDark={isDarkHexColor(draftColor)}
                />
              )}
              <div className="relative z-10">
                <div className="text-[10px] uppercase tracking-[0.14em] opacity-85 font-semibold">
                  {primaryEvent?.name ?? "ACARA UTAMA"} · {countdown.label.toUpperCase()}
                </div>
                <div className="font-serif-display text-2xl font-semibold mt-1">
                  {draftName.trim() || state.coupleName}
                </div>
                <div className="text-xs opacity-85 mt-1">
                  {primaryEvent?.date ? formatTanggalLengkapID(primaryEvent.date) : "Belum diatur"}
                </div>
              </div>
            </div>

            {/* Edit Nama Pengantin */}
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Nama pengantin
              </label>
              <input
                type="text"
                required
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Mis. Rani & Dimas"
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
            </div>

            {/* Unggah Foto Latar Kartu */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Foto latar kartu (opsional)
                </span>
                {hasHeroImage && (
                  <button
                    type="button"
                    disabled={heroImgBusy}
                    onClick={handleHeroImageRemove}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#A43832] hover:underline disabled:opacity-60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus foto
                  </button>
                )}
              </div>
              <label className="w-full min-h-[44px] px-3 rounded-xl border border-dashed border-[var(--accent-primary)]/50 bg-[var(--bg-surface)] flex items-center justify-center gap-2 text-xs font-semibold text-[var(--accent-primary)] cursor-pointer hover:bg-[var(--accent-soft)]/40 transition-colors">
                <ImageIcon className="w-4 h-4" />
                <span>
                  {heroImgBusy
                    ? "Memproses & mengunggah foto..."
                    : hasHeroImage
                    ? "Ganti foto latar kartu"
                    : "Unggah foto latar kartu"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={heroImgBusy}
                  onChange={handleHeroImageUpload}
                  className="hidden"
                />
              </label>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Foto otomatis dikompresi (maks ~500 KB) &amp; metadata lokasi dihapus agar kartu tetap tajam dan aman.
              </p>
              {heroImgErr && (
                <p className="text-xs text-[#A43832] font-medium">{heroImgErr}</p>
              )}
            </div>

            {/* Pilihan Palet Warna + Pemilih Warna Bebas */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Warna kartu {hasHeroImage ? "(dipakai jika foto dihapus)" : ""}
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] cursor-pointer">
                  <span>Pilih warna bebas</span>
                  <input
                    type="color"
                    aria-label="Pilih warna kustom kartu"
                    value={draftColor}
                    onChange={(e) => setDraftColor(e.target.value)}
                    className="w-7 h-7 rounded-md border border-[var(--border-subtle)] cursor-pointer bg-transparent"
                  />
                </label>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {HERO_COLOR_PRESETS.map((preset) => {
                  const selected = draftColor.toLowerCase() === preset.hex.toLowerCase();
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => setDraftColor(preset.hex)}
                      className={`p-2 rounded-xl border text-center transition-all ${
                        selected
                          ? "border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30"
                          : "border-[var(--border-subtle)]"
                      }`}
                    >
                      <span
                        className="block w-full h-6 rounded-lg border border-black/10"
                        style={{ backgroundColor: preset.hex }}
                      />
                      <span className="block text-[10px] mt-1 truncate font-medium">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pilihan Motif Ilustrasi */}
            <div>
              <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Motif sudut kartu
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "leaf", label: "Ranting Daun" },
                    { id: "floral", label: "Bunga Melati" },
                    { id: "none", label: "Polos" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setDraftMotif(m.id)}
                    className={`h-10 rounded-xl text-xs font-semibold border ${
                      draftMotif === m.id
                        ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-transparent"
                        : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
            >
              Simpan tampilan
            </button>

            <button
              type="button"
              onClick={() => {
                setShowHeroEditModal(false);
                navigateToLainnyaSub("acara");
              }}
              className="w-full text-center text-xs font-medium text-[var(--accent-primary)] underline py-1"
            >
              Ubah tanggal, jam, lokasi, anggaran &amp; acara lainnya →
            </button>
          </form>
        </ModalDialog>
      )}

      {/* Modal Pusat Pengingat & Pengumuman */}
      {showNotifDrawer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pusat Pengingat dan Pengumuman"
          className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full max-w-[430px] max-h-[85vh] bg-[var(--bg-surface)] rounded-t-3xl sm:rounded-2xl border border-[var(--border-subtle)] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
              <h2 className="font-serif-display text-xl font-semibold">
                Pengingat & Pengumuman
              </h2>
              <button
                type="button"
                onClick={() => setShowNotifDrawer(false)}
                aria-label="Tutup pengingat"
                className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-[var(--bg-subtle)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              {reminders.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">
                  Tidak ada pengingat mendesak saat ini.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {reminders.map((rem) => (
                    <div
                      key={rem.id}
                      className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex items-start justify-between gap-3"
                    >
                      <div>
                        <span
                          className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mb-1 ${
                            rem.bucket === "overdue"
                              ? "bg-[var(--status-danger-bg)] text-[var(--status-danger)]"
                              : rem.bucket === "today" || rem.bucket === "h1"
                              ? "bg-[var(--status-warning-bg)] text-[var(--status-warning)]"
                              : "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                          }`}
                        >
                          {rem.bucket === "overdue"
                            ? "Terlambat"
                            : rem.bucket === "today"
                            ? "Hari ini"
                            : rem.bucket === "h1"
                            ? "H-1"
                            : `H-${rem.daysDiff}`}
                        </span>
                        <p className="text-sm font-semibold">{rem.title}</p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {rem.subtitle} · {formatTanggalID(rem.dueDate)}
                        </p>
                      </div>
                      {rem.amount && (
                        <span className="text-xs font-bold tabular-nums shrink-0">
                          {formatRupiah(rem.amount)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {state.announcements.length > 0 && (
                <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                  <h3 className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                    Pengumuman Aplikasi
                  </h3>
                  {state.announcements.map((ann) => (
                    <div key={ann.id} className="p-3 rounded-xl bg-[var(--bg-subtle)] text-xs">
                      <p className="font-semibold">{ann.title}</p>
                      <p className="text-[var(--text-secondary)] mt-1">{ann.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function HeroBotanicalIllustration({ motif, isDark }: { motif: HeroMotif; isDark: boolean }) {
  const stroke = isDark ? "rgba(255,255,255,0.28)" : "rgba(53,94,82,0.26)";
  const fill = isDark ? "rgba(255,255,255,0.16)" : "rgba(53,94,82,0.18)";

  if (motif === "floral") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 180 150"
        className="pointer-events-none absolute right-0 bottom-0 h-full w-40 opacity-90"
      >
        <path d="M135 155 C132 105 142 65 162 20" stroke={stroke} strokeWidth="2" fill="none" />
        <circle cx="136" cy="82" r="14" fill={fill} stroke={stroke} strokeWidth="1.2" />
        <circle cx="152" cy="54" r="11" fill={fill} stroke={stroke} strokeWidth="1.2" />
        <circle cx="118" cy="112" r="12" fill={fill} stroke={stroke} strokeWidth="1.2" />
        <circle cx="158" cy="108" r="10" fill={fill} stroke={stroke} strokeWidth="1.2" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 180 150"
      className="pointer-events-none absolute right-0 bottom-0 h-full w-40 opacity-95"
    >
      <path d="M148 155 C138 100 125 55 110 8" stroke={stroke} strokeWidth="1.8" fill="none" />
      {/* Daun kanan & kiri seperti ranting zaitun */}
      <path d="M120 42 C100 35 88 20 96 10 C110 14 122 28 120 42 Z" fill={fill} stroke={stroke} strokeWidth="1.2" />
      <path d="M126 52 C142 36 160 28 166 40 C158 54 140 58 126 52 Z" fill={fill} stroke={stroke} strokeWidth="1.2" />
      <path d="M130 78 C108 72 95 56 104 45 C118 48 130 62 130 78 Z" fill={fill} stroke={stroke} strokeWidth="1.2" />
      <path d="M135 86 C152 70 170 65 174 78 C164 90 146 92 135 86 Z" fill={fill} stroke={stroke} strokeWidth="1.2" />
      <path d="M139 114 C118 110 106 94 115 84 C128 87 139 100 139 114 Z" fill={fill} stroke={stroke} strokeWidth="1.2" />
      <path d="M144 124 C158 110 172 108 175 120 C166 130 152 130 144 124 Z" fill={fill} stroke={stroke} strokeWidth="1.2" />
    </svg>
  );
}

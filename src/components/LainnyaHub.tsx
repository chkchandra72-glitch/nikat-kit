"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  ChevronRight,
  Download,
  FileText,
  Gift,
  Image as ImageIcon,
  LogOut,
  MapPin,
  Megaphone,
  Palette,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Store,
  Trash2,
  Upload,
  UsersRound,
  WifiOff,
} from "lucide-react";
import { downloadFullArchiveZip } from "@/lib/export-utils";
import {
  exportChecklistPdf,
  exportCommitteePdf,
  exportDocumentsPdf,
  exportFinancePdf,
  exportGiftsPdf,
  exportGuestsPdf,
  exportMoodboardPdf,
  exportNotesPdf,
  exportRundownPdf,
  exportVendorsPdf,
} from "@/lib/pdf-export";
import { formatTanggalID } from "@/lib/format";
import { compressImageAndStripExif } from "@/lib/image-utils";
import { ThemeName, WeddingEvent } from "@/lib/types";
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
    updateWeddingProfile,
    updateProfilePhoto,
    addCommitteeMember,
    deleteCommitteeMember,
    addEvent,
    updateEvent,
    deleteEvent,
    setSimulatedToday,
    toggleLicenseSuspend,
    publishAdminAnnouncement,
    logout,
    resetDemoData,
    isOfflineSim,
    setIsOfflineSim,
    setShowGuideModal,
    showToast,
  } = useWedding();

  // Zip export state
  const [zipBusy, setZipBusy] = useState(false);
  const [zipFailedImages, setZipFailedImages] = useState<string[]>([]);

  // Event add / edit modals
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [evName, setEvName] = useState("");
  const [evDate, setEvDate] = useState("");
  const [evTime, setEvTime] = useState("10:00");
  const [evTz, setEvTz] = useState("WIB");
  const [evLoc, setEvLoc] = useState("");
  const [editingEvent, setEditingEvent] = useState<WeddingEvent | null>(null);

  // Wedding profile drafts
  const [profCouple, setProfCouple] = useState(state.coupleName);
  const [profCap, setProfCap] = useState(String(state.budgetCap));
  const [profGuests, setProfGuests] = useState(String(state.targetGuestCount));
  const [profPrimaryEv, setProfPrimaryEv] = useState(state.primaryEventId);
  const [profSyncedKey, setProfSyncedKey] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);

  // Panitia modal state
  const [panitiaFilter, setPanitiaFilter] = useState("all");
  const [showPanitiaModal, setShowPanitiaModal] = useState(false);
  const [panName, setPanName] = useState("");
  const [panRole, setPanRole] = useState("");
  const [panEventId, setPanEventId] = useState("shared");
  const [panPhone, setPanPhone] = useState("");
  const [panNote, setPanNote] = useState("");

  // Admin sim announcement
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");

  if (subView === "vendor") return <VendorScreen />;
  if (subView === "moodboard") return <MoodboardScreen />;
  if (subView === "seserahan") return <SeserahanScreen />;
  if (subView === "catatan") return <CatatanScreen />;

  if (subView === "panitia") {
    const filteredCommittee = state.committee.filter(
      (c) => panitiaFilter === "all" || c.eventId === panitiaFilter || c.eventId === "shared"
    );
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <SubHeader title="Susunan Panitia" onBack={() => setSubView("main")} />
          <button
            type="button"
            onClick={() => exportCommitteePdf(state, panitiaFilter)}
            aria-label="Unduh PDF Susunan Panitia"
            className="h-9 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>Unduh PDF</span>
          </button>
        </div>

        <div className="rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
          Catatan internal peran keluarga & koordinator lapangan milik pasangan (tidak membuat akun akses pihak luar).
        </div>

        <select
          aria-label="Filter acara panitia"
          value={panitiaFilter}
          onChange={(e) => setPanitiaFilter(e.target.value)}
          className="w-full h-11 px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm font-medium"
        >
          <option value="all">Semua acara</option>
          {state.events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.name}
            </option>
          ))}
        </select>

        {filteredCommittee.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-sm text-[var(--text-secondary)]">
            Belum ada panitia tercatat untuk acara ini.
          </div>
        ) : (
          <ul className="space-y-2.5">
            {filteredCommittee.map((member) => {
              const evName =
                member.eventId === "shared"
                  ? "Semua acara"
                  : state.events.find((e) => e.id === member.eventId)?.name ?? "Acara";
              return (
                <li
                  key={member.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{member.name}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                        {member.role}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">{evName}</p>
                    {member.phone && (
                      <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        <span>{member.phone}</span>
                      </p>
                    )}
                    {member.note && (
                      <p className="text-xs text-[var(--text-secondary)]">{member.note}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCommitteeMember(member.id)}
                    aria-label={`Hapus ${member.name}`}
                    className="w-10 h-10 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--status-danger)] shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <button
          type="button"
          onClick={() => setShowPanitiaModal(true)}
          className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah panitia</span>
        </button>

        {showPanitiaModal && (
          <ModalDialog title="Tambah Anggota Panitia" onClose={() => setShowPanitiaModal(false)}>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!panName.trim() || !panRole.trim()) return;
                await addCommitteeMember({
                  name: panName.trim(),
                  role: panRole.trim(),
                  eventId: panEventId,
                  phone: panPhone.trim(),
                  note: panNote.trim(),
                });
                setPanName("");
                setPanRole("");
                setPanPhone("");
                setPanNote("");
                setShowPanitiaModal(false);
              }}
              className="space-y-3"
            >
              <input
                type="text"
                required
                placeholder="Nama panitia / koordinator"
                value={panName}
                onChange={(e) => setPanName(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
              <input
                type="text"
                required
                placeholder="Peran (mis. MC, PIC Konsumsi, Penerima Tamu)"
                value={panRole}
                onChange={(e) => setPanRole(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={panEventId}
                  onChange={(e) => setPanEventId(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                >
                  <option value="shared">Semua acara</option>
                  {state.events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  placeholder="No. kontak (opsional)"
                  value={panPhone}
                  onChange={(e) => setPanPhone(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Catatan tugas (opsional)"
                value={panNote}
                onChange={(e) => setPanNote(e.target.value)}
                className="w-full p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
              >
                Simpan panitia
              </button>
            </form>
          </ModalDialog>
        )}
      </div>
    );
  }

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
    const syncKey = `${state.coupleName}-${state.budgetCap}-${state.targetGuestCount}-${state.primaryEventId}`;
    if (profSyncedKey !== syncKey) {
      setProfCouple(state.coupleName);
      setProfCap(String(state.budgetCap));
      setProfGuests(String(state.targetGuestCount));
      setProfPrimaryEv(state.primaryEventId);
      setProfSyncedKey(syncKey);
    }

    return (
      <div className="space-y-4">
        <SubHeader title="Profil & Acara Pernikahan" onBack={() => setSubView("main")} />

        {/* Foto Profil Pasangan (F33) */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={state.profileImageUrl || "/images/login-couple.jpg"}
              alt={state.coupleName}
              className="w-14 h-14 rounded-full object-cover border border-[var(--border-subtle)] shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">Foto profil pasangan</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Maks. 500 KB, tersimpan privat dan tampil di avatar Beranda.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-1.5 shrink-0">
            <label className="px-3 h-9 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{photoBusy ? "Mengunggah..." : "Unggah"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={photoBusy}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setPhotoBusy(true);
                  try {
                    const compressed = await compressImageAndStripExif(file, 500 * 1024);
                    const dataUrl = await new Promise<string>((resolve) => {
                      const reader = new FileReader();
                      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
                      reader.readAsDataURL(compressed.blob);
                    });
                    const res = await updateProfilePhoto(compressed.blob, dataUrl);
                    if (!res.ok) showToast(res.error || "Gagal mengganti foto profil.");
                  } catch (err) {
                    showToast(err instanceof Error ? err.message : "Gagal memproses foto.");
                  } finally {
                    setPhotoBusy(false);
                    e.target.value = "";
                  }
                }}
                className="sr-only"
              />
            </label>
            {state.profileImageUrl && (
              <button
                type="button"
                disabled={photoBusy}
                onClick={() => updateProfilePhoto(null)}
                className="text-[11px] text-[var(--status-danger)] underline"
              >
                Reset foto
              </button>
            )}
          </div>
        </section>

        {/* Profil Pasangan, Pagu & Target Tamu */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Profil & Target Pernikahan</h2>
            <button
              type="button"
              onClick={() => setSubView("tema")}
              className="text-xs font-medium text-[var(--accent-primary)] underline"
            >
              Atur tema & warna
            </button>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await updateWeddingProfile({
                coupleName: profCouple.trim() || state.coupleName,
                budgetCap: Math.max(0, parseInt(profCap, 10) || 0),
                targetGuestCount: Math.max(0, parseInt(profGuests, 10) || 0),
                primaryEventId: profPrimaryEv,
              });
            }}
            className="space-y-3"
          >
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Nama pasangan
              </label>
              <input
                type="text"
                required
                value={profCouple}
                onChange={(e) => setProfCouple(e.target.value)}
                placeholder="Mis. Rani & Dimas"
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
                  value={profCap}
                  onChange={(e) => setProfCap(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Target jumlah orang
                </label>
                <input
                  type="number"
                  min="0"
                  value={profGuests}
                  onChange={(e) => setProfGuests(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
                />
              </div>
            </div>

            {state.events.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Acara utama untuk hitung mundur Beranda
                </label>
                <select
                  value={profPrimaryEv}
                  onChange={(e) => setProfPrimaryEv(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                >
                  {state.events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
            >
              Simpan profil pernikahan
            </button>
          </form>
        </section>

        {/* Daftar Acara (Edit Nama, Tanggal, Jam, Lokasi) */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-semibold">Rangkaian Acara ({state.events.length})</h2>
            <span className="text-[11px] text-[var(--text-secondary)]">
              Ubah tanggal menggeser tugas template otomatis
            </span>
          </div>

          <div className="space-y-3">
            {state.events.map((ev) => (
              <div
                key={ev.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold">{ev.name}</h3>
                      {ev.id === state.primaryEventId && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold">
                          Acara Utama
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                      {ev.date ? formatTanggalID(ev.date) : "Tanggal belum diatur"} · {ev.time || "09:00"} {ev.timezone}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-[var(--accent-primary)]" />
                      <span>{ev.location || "Lokasi belum diatur"}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingEvent({ ...ev })}
                      aria-label={`Ubah acara ${ev.name}`}
                      className="px-3 h-9 rounded-xl border border-[var(--border-subtle)] text-xs font-medium flex items-center gap-1.5 hover:bg-[var(--bg-subtle)]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Ubah</span>
                    </button>
                    {state.events.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Hapus acara "${ev.name}" beserta tugas terkait?`)) {
                            deleteEvent(ev.id);
                          }
                        }}
                        aria-label={`Hapus acara ${ev.name}`}
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--status-danger)]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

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

        {/* Modal Edit Acara Lengkap */}
        {editingEvent && (
          <ModalDialog title={`Ubah ${editingEvent.name}`} onClose={() => setEditingEvent(null)}>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!editingEvent.name.trim()) return;
                await updateEvent({
                  ...editingEvent,
                  name: editingEvent.name.trim(),
                  location: editingEvent.location.trim(),
                });
                setEditingEvent(null);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Nama acara
                </label>
                <input
                  type="text"
                  required
                  value={editingEvent.name}
                  onChange={(e) => setEditingEvent({ ...editingEvent, name: e.target.value })}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">
                    Tanggal acara
                  </label>
                  {editingEvent.date && (
                    <button
                      type="button"
                      onClick={() => setEditingEvent({ ...editingEvent, date: "" })}
                      className="text-[11px] text-[var(--accent-primary)] underline"
                    >
                      Kosongkan (belum pasti)
                    </button>
                  )}
                </div>
                <input
                  type="date"
                  value={editingEvent.date}
                  onChange={(e) => setEditingEvent({ ...editingEvent, date: e.target.value })}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Waktu mulai
                  </label>
                  <input
                    type="time"
                    value={editingEvent.time}
                    onChange={(e) => setEditingEvent({ ...editingEvent, time: e.target.value })}
                    className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Zona waktu
                  </label>
                  <select
                    value={editingEvent.timezone}
                    onChange={(e) =>
                      setEditingEvent({ ...editingEvent, timezone: e.target.value })
                    }
                    className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                  >
                    <option value="WIB">WIB</option>
                    <option value="WITA">WITA</option>
                    <option value="WIT">WIT</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Lokasi acara
                </label>
                <input
                  type="text"
                  placeholder="Mis. Pendopo Taman Aruna, Sleman"
                  value={editingEvent.location}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, location: e.target.value })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
              >
                Simpan perubahan acara
              </button>
            </form>
          </ModalDialog>
        )}

        {showAddEvent && (
          <ModalDialog title="Tambah Acara" onClose={() => setShowAddEvent(false)}>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!evName.trim()) return;
                await addEvent({
                  name: evName.trim(),
                  date: evDate,
                  time: evTime,
                  timezone: evTz,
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
                placeholder="Nama acara (mis. Lamaran / Resepsi / Unduh Mantu)"
                value={evName}
                onChange={(e) => setEvName(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
              <input
                type="date"
                value={evDate}
                onChange={(e) => setEvDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="time"
                  value={evTime}
                  onChange={(e) => setEvTime(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
                <select
                  value={evTz}
                  onChange={(e) => setEvTz(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                >
                  <option value="WIB">WIB</option>
                  <option value="WITA">WITA</option>
                  <option value="WIT">WIT</option>
                </select>
              </div>
              <input
                type="text"
                placeholder="Lokasi acara"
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

        {/* Pusat Unduh PDF Per Menu (Siap Kirim ke Vendor) */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div>
            <h2 className="text-sm font-semibold">Unduh PDF per menu (siap kirim ke vendor)</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
              Pilih data per bagian untuk dibagikan lewat WhatsApp atau email ke WO, MC, katering, venue, maupun keluarga.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                {
                  label: "Rundown Acara",
                  action: () => exportRundownPdf(state, state.primaryEventId || state.events[0]?.id || ""),
                },
                { label: "Daftar Tamu", action: () => exportGuestsPdf(state, "all") },
                { label: "Susunan Panitia", action: () => exportCommitteePdf(state, "all") },
                { label: "Vendor Saya", action: () => exportVendorsPdf(state, "Semua") },
                { label: "Keuangan & Anggaran", action: () => exportFinancePdf(state) },
                { label: "Checklist Persiapan", action: () => exportChecklistPdf(state, "all", "all") },
                { label: "Dokumen Nikah", action: () => exportDocumentsPdf(state, "all", "all") },
                { label: "Seserahan", action: () => exportGiftsPdf(state, "Semua") },
                { label: "Moodboard", action: () => exportMoodboardPdf(state, "Semua") },
                { label: "Catatan Diskusi", action: () => exportNotesPdf(state, "") },
              ] as const
            ).map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={btn.action}
                className="h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-xs font-medium flex items-center justify-between gap-2 text-left transition-colors"
              >
                <span className="truncate">{btn.label}</span>
                <Download className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
              </button>
            ))}
          </div>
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
    { id: "acara", title: "Profil & acara pernikahan", desc: `${state.coupleName} · ${state.events.length} acara`, icon: Calendar },
    { id: "panitia", title: "Susunan panitia", desc: `${state.committee.length} koordinator tercatat`, icon: UsersRound },
    { id: "vendor", title: "Vendor saya", desc: `${state.vendors.filter((v) => !v.archived).length} vendor aktif`, icon: Store },
    { id: "seserahan", title: "Seserahan", desc: `${state.gifts.length} barang tercatat`, icon: Gift },
    { id: "moodboard", title: "Moodboard", desc: `${state.inspirations.length} inspirasi tersimpan`, icon: ImageIcon },
    { id: "catatan", title: "Catatan diskusi", desc: `${state.notes.length} catatan`, icon: FileText },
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
        <button
          type="button"
          onClick={() => setShowGuideModal(true)}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-canvas)] transition-colors touch-target"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-[var(--accent-primary)]" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold">Panduan penggunaan</div>
              <div className="text-xs text-[var(--text-secondary)] truncate">
                Langkah cepat memakai seluruh fitur NikahKit
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
        </button>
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

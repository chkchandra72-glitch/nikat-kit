"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Mail,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  downloadGuestTemplateXlsx,
  exportGuestsXlsx,
  ParsedGuestRow,
  parseGuestImportFile,
} from "@/lib/export-utils";
import { exportGuestsPdf } from "@/lib/pdf-export";
import {
  formatTanggalID,
  getInitials,
  normalizeWhatsAppNumber,
} from "@/lib/format";
import { GuestItem } from "@/lib/types";
import { ModalDialog } from "./PersiapanScreen";
import { useWedding } from "./WeddingContext";

export function TamuScreen() {
  const {
    state,
    addGuest,
    bulkImportGuests,
    deleteGuest,
    updateWaTemplate,
    showToast,
  } = useWedding();

  const defaultEventId =
    state.events.find((e) => e.name.toLowerCase().includes("resepsi"))?.id ??
    state.events[0]?.id ??
    "all";
  const [selectedEventId, setSelectedEventId] = useState<string>(defaultEventId);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAllRows, setShowAllRows] = useState(false);

  // Add Guest modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [gName, setGName] = useState("");
  const [gGroup, setGGroup] = useState("Keluarga Besar");
  const [gPhone, setGPhone] = useState("");
  const [gNote, setGNote] = useState("");
  const [gEventPax, setGEventPax] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const ev of state.events) {
      map[ev.id] = ev.id === defaultEventId ? 2 : 0;
    }
    return map;
  });
  const [gError, setGError] = useState<string | null>(null);

  // WhatsApp Preview Modal (F11)
  const [waGuest, setWaGuest] = useState<GuestItem | null>(null);
  const [waDraftText, setWaDraftText] = useState("");
  const [waOptionalLink, setWaOptionalLink] = useState("");

  // Excel Import/Export Modal (F10)
  const [showExcelModal, setShowExcelModal] = useState(false);
  const [importRows, setImportRows] = useState<ParsedGuestRow[] | null>(null);
  const [importFileError, setImportFileError] = useState<string | null>(null);

  const eventGuests = useMemo(() => {
    return state.guests.filter((g) => {
      if (selectedEventId === "all") return true;
      return g.events.some((ev) => ev.eventId === selectedEventId);
    });
  }, [state.guests, selectedEventId]);

  const totalInvitations = eventGuests.length;
  const totalPax = useMemo(() => {
    return eventGuests.reduce((sum, g) => {
      if (selectedEventId === "all") {
        // Maksimum pax per tamu atau jumlah per keikutsertaan sesuai acara
        const maxPax = Math.max(0, ...g.events.map((e) => e.pax));
        return sum + maxPax;
      }
      const ev = g.events.find((e) => e.eventId === selectedEventId);
      return sum + (ev?.pax ?? 0);
    }, 0);
  }, [eventGuests, selectedEventId]);

  const filteredGuests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return eventGuests;
    return eventGuests.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.group.toLowerCase().includes(q) ||
        g.phone.includes(q)
    );
  }, [eventGuests, searchQuery]);

  const visibleGuests = showAllRows ? filteredGuests : filteredGuests.slice(0, 20);

  const openWaPreview = (guest: GuestItem) => {
    const activeEvent =
      state.events.find((e) => e.id === selectedEventId) ??
      state.events.find((e) => guest.events.some((ge) => ge.eventId === e.id)) ??
      state.events[0];

    const filled = state.waTemplate
      .replaceAll("{nama}", guest.name)
      .replaceAll("{acara}", activeEvent?.name ?? "Pernikahan")
      .replaceAll(
        "{tanggal}",
        activeEvent?.date ? formatTanggalID(activeEvent.date) : "menyusul"
      )
      .replaceAll("{tempat}", activeEvent?.location || "lokasi acara");

    setWaGuest(guest);
    setWaDraftText(filled);
    setWaOptionalLink("");
  };

  const handleExcelFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setImportFileError(null);
      const parsed = await parseGuestImportFile(file, state.events, state.guests);
      if (parsed.length === 0) {
        setImportFileError("Berkas tidak memiliki baris data tamu.");
        return;
      }
      setImportRows(parsed);
    } catch {
      setImportFileError("Berkas Excel tidak dapat dibaca. Gunakan template XLSX.");
    }
  };

  const handleConfirmImport = () => {
    if (!importRows) return;
    const validRows = importRows.filter((r) => r.errors.length === 0 && r.matchedEventId);
    if (validRows.length === 0) {
      showToast("Tidak ada baris valid untuk diimpor.");
      return;
    }
    bulkImportGuests(
      validRows.map((r) => ({
        name: r.name,
        phone: r.phone,
        group: r.group,
        note: r.note,
        events: [{ eventId: r.matchedEventId!, pax: r.pax }],
      }))
    );
    setImportRows(null);
    setShowExcelModal(false);
  };

  const handleAddGuestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gName.trim()) {
      setGError("Nama tamu wajib diisi.");
      return;
    }
    const chosenEvents = Object.entries(gEventPax)
      .filter(([, pax]) => pax > 0)
      .map(([eventId, pax]) => ({ eventId, pax: Math.floor(pax) }));

    if (chosenEvents.length === 0) {
      setGError("Pilih minimal satu acara dengan jumlah orang positif.");
      return;
    }
    setGError(null);
    addGuest({
      name: gName.trim(),
      group: gGroup.trim() || "Umum",
      phone: gPhone.trim(),
      note: gNote.trim(),
      events: chosenEvents,
    });
    setGName("");
    setGPhone("");
    setGNote("");
    setShowAddModal(false);
  };

  return (
    <div className="space-y-4">
      {/* Header + Tombol PDF & Excel (F10) */}
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-serif-display text-[30px] leading-tight font-semibold">
          Daftar tamu
        </h1>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => exportGuestsPdf(state, selectedEventId)}
            aria-label="Unduh PDF Daftar Tamu"
            className="h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={() => setShowExcelModal(true)}
            className="h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>Excel</span>
          </button>
        </div>
      </div>

      {/* Dropdown Acara */}
      <div>
        <select
          aria-label="Filter acara tamu"
          value={selectedEventId}
          onChange={(e) => setSelectedEventId(e.target.value)}
          className="w-full h-11 px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm font-medium"
        >
          <option value="all">Semua acara (kontak unik)</option>
          {state.events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.name}
            </option>
          ))}
        </select>
      </div>

      {/* Dua Kartu Metrik: Undangan & Orang (F09) */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--bg-subtle)] flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4 text-[var(--accent-primary)]" />
          </div>
          <div>
            <div className="text-xl font-bold tabular-nums leading-tight">{totalInvitations}</div>
            <div className="text-xs text-[var(--text-secondary)]">Undangan</div>
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--bg-subtle)] flex items-center justify-center shrink-0">
            <Users className="w-4 h-4 text-[var(--accent-primary)]" />
          </div>
          <div>
            <div className="text-xl font-bold tabular-nums leading-tight">{totalPax}</div>
            <div className="text-xs text-[var(--text-secondary)]">Orang</div>
          </div>
        </div>
      </div>

      {/* Pencarian + Tombol Reset */}
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 pointer-events-none" />
        <input
          type="search"
          aria-label="Cari tamu"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari tamu atau kelompok..."
          className="w-full h-11 pl-10 pr-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            aria-label="Reset pencarian tamu"
            className="absolute right-1 w-10 h-10 flex items-center justify-center text-[var(--text-secondary)]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Daftar Tamu */}
      {filteredGuests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center space-y-2">
          <p className="text-sm text-[var(--text-secondary)]">
            {searchQuery
              ? "Tamu tidak ditemukan."
              : "Belum ada tamu terdaftar untuk acara ini."}
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="px-4 h-10 rounded-xl bg-[var(--bg-subtle)] text-xs font-semibold"
            >
              Reset pencarian
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
          <ul className="divide-y divide-[var(--border-subtle)]">
            {visibleGuests.map((guest) => {
              const phoneInfo = normalizeWhatsAppNumber(guest.phone);
              const evEntry =
                selectedEventId === "all"
                  ? guest.events.map((e) => e.pax).reduce((a, b) => Math.max(a, b), 0)
                  : guest.events.find((e) => e.eventId === selectedEventId)?.pax ?? 0;

              return (
                <li
                  key={guest.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] text-xs font-bold flex items-center justify-center shrink-0">
                      {getInitials(guest.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{guest.name}</p>
                      <p className="text-[11px] text-[var(--text-secondary)] truncate">
                        {guest.group} · <span className="tabular-nums">{evEntry} orang</span>
                        {!phoneInfo.valid && " · Tanpa nomor WA"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={!phoneInfo.valid}
                      onClick={() => openWaPreview(guest)}
                      title={
                        phoneInfo.valid
                          ? `Buka pratinjau WhatsApp untuk ${guest.name}`
                          : "Nomor WhatsApp kosong atau tidak valid"
                      }
                      aria-label={
                        phoneInfo.valid
                          ? `Draf WhatsApp untuk ${guest.name}`
                          : `WhatsApp nonaktif untuk ${guest.name} karena nomor kosong`
                      }
                      className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${
                        phoneInfo.valid
                          ? "text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                          : "text-[var(--text-secondary)]/35 cursor-not-allowed"
                      }`}
                    >
                      <MessageCircle className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteGuest(guest.id)}
                      aria-label={`Hapus tamu ${guest.name}`}
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--status-danger)]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          {filteredGuests.length > 20 && (
            <button
              type="button"
              onClick={() => setShowAllRows(!showAllRows)}
              className="w-full py-3 text-xs font-semibold text-[var(--accent-primary)] border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            >
              {showAllRows
                ? "Tampilkan lebih ringkas (20 teratas)"
                : `Tampilkan semua ${filteredGuests.length} tamu`}
            </button>
          )}
        </div>
      )}

      {/* CTA Utama Tambah Tamu */}
      <button
        type="button"
        onClick={() => {
          const nextMap: Record<string, number> = {};
          for (const ev of state.events) {
            nextMap[ev.id] = ev.id === selectedEventId || state.events.length === 1 ? 2 : 0;
          }
          setGEventPax(nextMap);
          setGError(null);
          setShowAddModal(true);
        }}
        className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        <span>Tambah tamu</span>
      </button>

      {/* Modal Tambah Tamu */}
      {showAddModal && (
        <ModalDialog title="Tambah Tamu" onClose={() => setShowAddModal(false)}>
          <form onSubmit={handleAddGuestSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Nama tamu / keluarga
              </label>
              <input
                type="text"
                required
                value={gName}
                onChange={(e) => setGName(e.target.value)}
                placeholder="Mis. Keluarga Pak Hendro"
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Kelompok
                </label>
                <input
                  type="text"
                  value={gGroup}
                  onChange={(e) => setGGroup(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  No. WhatsApp (opsional)
                </label>
                <input
                  type="tel"
                  value={gPhone}
                  onChange={(e) => setGPhone(e.target.value)}
                  placeholder="0812..."
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
            </div>
            <div className="space-y-2 pt-1">
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                Jumlah orang per acara (0 jika tidak diundang)
              </span>
              {state.events.map((ev) => (
                <div key={ev.id} className="flex items-center justify-between gap-2">
                  <span className="text-sm">{ev.name}</span>
                  <input
                    type="number"
                    min="0"
                    value={gEventPax[ev.id] ?? 0}
                    onChange={(e) =>
                      setGEventPax((prev) => ({
                        ...prev,
                        [ev.id]: Math.max(0, parseInt(e.target.value, 10) || 0),
                      }))
                    }
                    className="w-20 h-10 px-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-center tabular-nums"
                  />
                </div>
              ))}
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Catatan
              </label>
              <input
                type="text"
                value={gNote}
                onChange={(e) => setGNote(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
            </div>
            {gError && (
              <p role="alert" className="text-xs text-[var(--status-danger)] bg-[var(--status-danger-bg)] p-2.5 rounded-xl">
                {gError}
              </p>
            )}
            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
            >
              Simpan tamu
            </button>
          </form>
        </ModalDialog>
      )}

      {/* Modal Pratinjau Draf WhatsApp (F11) */}
      {waGuest && (
        <ModalDialog title="Pratinjau Draf WhatsApp" onClose={() => setWaGuest(null)}>
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-[var(--bg-subtle)] text-xs">
              Penerima: <strong>{waGuest.name}</strong> ({waGuest.phone})
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Tautan tambahan (opsional, mis. peta lokasi)
              </label>
              <input
                type="url"
                value={waOptionalLink}
                onChange={(e) => setWaOptionalLink(e.target.value)}
                placeholder="https://maps.contoh.id/taman-aruna"
                className="w-full h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Isi draf pesan (dapat diedit)
              </label>
              <textarea
                rows={5}
                value={waDraftText}
                onChange={(e) => setWaDraftText(e.target.value)}
                className="w-full p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm leading-relaxed"
              />
            </div>
            <button
              type="button"
              onClick={() => updateWaTemplate(waDraftText)}
              className="text-xs text-[var(--accent-primary)] underline"
            >
              Simpan teks ini sebagai template default
            </button>

            <div className="pt-2 space-y-2">
              {(() => {
                const norm = normalizeWhatsAppNumber(waGuest.phone);
                const finalMsg = waOptionalLink.trim()
                  ? `${waDraftText}\n\nTautan: ${waOptionalLink.trim()}`
                  : waDraftText;
                const waHref = `https://wa.me/${norm.waDigits}?text=${encodeURIComponent(finalMsg)}`;
                return (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      showToast("Membuka draf di WhatsApp. Tekan Kirim sendiri di aplikasi WhatsApp.");
                    }}
                    className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2"
                  >
                    <span>Buka WhatsApp</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                );
              })()}
              <p className="text-[11px] text-center text-[var(--text-secondary)]">
                Nikah Kit tidak mengirim pesan otomatis dan tidak menandai pesan terkirim secara otomatis.
              </p>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* Modal Impor / Ekspor Excel (F10) */}
      {showExcelModal && (
        <ModalDialog title="Impor & Ekspor Excel" onClose={() => setShowExcelModal(false)}>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => downloadGuestTemplateXlsx(state.events)}
                className="h-11 px-3 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Template XLSX</span>
              </button>
              <button
                type="button"
                onClick={() => exportGuestsXlsx(state.guests, state.events)}
                className="h-11 px-3 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Ekspor Tamu</span>
              </button>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2.5">
              <label className="block text-xs font-semibold">Impor berkas XLSX</label>
              <label className="w-full h-20 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex flex-col items-center justify-center gap-1 cursor-pointer text-xs text-[var(--text-secondary)]">
                <Upload className="w-5 h-5 text-[var(--accent-primary)]" />
                <span>Pilih berkas .xlsx (maks 500+ baris)</span>
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleExcelFile}
                  className="sr-only"
                />
              </label>

              {importFileError && (
                <p role="alert" className="text-xs text-[var(--status-danger)]">
                  {importFileError}
                </p>
              )}

              {importRows && (
                <div className="space-y-2.5">
                  <div className="text-xs font-medium flex items-center justify-between">
                    <span>
                      Pratinjau: {importRows.filter((r) => r.errors.length === 0).length} valid ·{" "}
                      {importRows.filter((r) => r.errors.length > 0).length} bermasalah
                    </span>
                    <button
                      type="button"
                      onClick={() => setImportRows(null)}
                      className="text-[var(--status-danger)] underline"
                    >
                      Batal pratinjau
                    </button>
                  </div>
                  <div className="max-h-48 overflow-y-auto border border-[var(--border-subtle)] rounded-xl divide-y divide-[var(--border-subtle)] text-xs">
                    {importRows.slice(0, 40).map((row) => (
                      <div key={row.rowIndex} className="p-2.5 space-y-0.5">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">
                            Baris {row.rowIndex}: {row.name || "(kosong)"}
                          </span>
                          <span className="tabular-nums">{row.pax} org</span>
                        </div>
                        {row.errors.length > 0 && (
                          <p className="text-[var(--status-danger)]">{row.errors.join(", ")}</p>
                        )}
                        {row.isDuplicateWarning && (
                          <p className="text-[var(--status-warning)] flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Mirip tamu yang sudah ada
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleConfirmImport}
                    className="w-full h-11 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
                  >
                    Impor baris valid (lewati yang bermasalah)
                  </button>
                </div>
              )}
            </div>
          </div>
        </ModalDialog>
      )}
    </div>
  );
}

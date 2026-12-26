"use client";

import React, { useState } from "react";
import { AlertTriangle, Check, Download, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { exportGiftsPdf, exportNotesPdf } from "@/lib/pdf-export";
import { GiftItem, NoteItem } from "@/lib/types";
import { SubHeader } from "./LainnyaHub";
import { ModalDialog } from "./PersiapanScreen";
import { useWedding } from "./WeddingContext";

export function SeserahanScreen() {
  const { state, setSubView, addGift, toggleGiftPurchased, deleteGift } = useWedding();
  const [partyFilter, setPartyFilter] = useState<"Semua" | "Pria" | "Wanita">("Semua");
  const [showAdd, setShowAdd] = useState(false);

  const [name, setName] = useState("");
  const [party, setParty] = useState<GiftItem["party"]>("Pria");
  const [qty, setQty] = useState("1");
  const [price, setPrice] = useState("");

  const filtered = state.gifts.filter((g) => partyFilter === "Semua" || g.party === partyFilter);
  const totalEst = filtered.reduce((s, g) => s + g.quantity * g.unitPrice, 0);
  const totalActual = filtered.reduce((s, g) => s + (g.actualAmount ?? 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <SubHeader title="Seserahan" onBack={() => setSubView("main")} />
        <button
          type="button"
          onClick={() => exportGiftsPdf(state, partyFilter)}
          aria-label="Unduh PDF Seserahan"
          className="h-9 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span>Unduh PDF</span>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {(["Semua", "Pria", "Wanita"] as const).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPartyFilter(p)}
            className={`h-9 rounded-full text-xs font-semibold border ${
              partyFilter === p
                ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-transparent"
                : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
            }`}
          >
            {p === "Semua" ? "Semua" : `Dari ${p}`}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 tabular-nums">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
          <div className="text-[11px] text-[var(--text-secondary)]">Perkiraan total</div>
          <div className="text-base font-bold mt-0.5">{formatRupiah(totalEst)}</div>
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
          <div className="text-[11px] text-[var(--text-secondary)]">Nilai aktual dibeli</div>
          <div className="text-base font-bold mt-0.5">{formatRupiah(totalActual)}</div>
        </div>
      </div>

      <ul className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)]">
        {filtered.map((g) => (
          <li key={g.id} className="p-3.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => toggleGiftPurchased(g.id)}
              className="flex items-center gap-3 text-left flex-1 min-w-0 touch-target"
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border-2 ${
                  g.purchased
                    ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                    : "border-[var(--text-secondary)]/50"
                }`}
              >
                {g.purchased && <Check className="w-3.5 h-3.5" />}
              </span>
              <div className="min-w-0">
                <p className={`text-sm font-medium ${g.purchased ? "line-through text-[var(--text-secondary)]" : ""}`}>
                  {g.name}
                </p>
                <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                  Pihak {g.party} · {g.quantity} × {formatRupiah(g.unitPrice)}
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => deleteGift(g.id)}
              aria-label={`Hapus ${g.name}`}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--status-danger)]"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => setShowAdd(true)}
        className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        <span>Tambah barang seserahan</span>
      </button>

      {showAdd && (
        <ModalDialog title="Tambah Seserahan" onClose={() => setShowAdd(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              addGift({
                name: name.trim(),
                party,
                quantity: Math.max(1, parseInt(qty, 10) || 1),
                unitPrice: Math.max(0, parseInt(price, 10) || 0),
                actualAmount: null,
                purchased: false,
                link: "",
                budgetItemId: null,
                linkedPaymentId: null,
              });
              setName("");
              setPrice("");
              setShowAdd(false);
            }}
            className="space-y-3"
          >
            <input
              type="text"
              required
              placeholder="Nama barang"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={party}
                onChange={(e) => setParty(e.target.value as GiftItem["party"])}
                className="h-11 px-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs"
              >
                <option value="Pria">Dari Pria</option>
                <option value="Wanita">Dari Wanita</option>
              </select>
              <input
                type="number"
                min="1"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                placeholder="Jml"
                className="h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
              />
              <input
                type="number"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Harga (Rp)"
                className="h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
            >
              Simpan barang
            </button>
          </form>
        </ModalDialog>
      )}
    </div>
  );
}

export function CatatanScreen() {
  const { state, isLiveSupabase, demoModeAllowed, setSubView, saveNote, deleteNote, simulateRemoteNoteEdit } = useWedding();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<NoteItem | null>(null);
  const [isNew, setIsNew] = useState(false);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [eventId, setEventId] = useState("");
  const [loadedVersion, setLoadedVersion] = useState<number>(1);
  const [conflictBanner, setConflictBanner] = useState(false);

  const filtered = state.notes.filter(
    (n) =>
      n.title.toLowerCase().includes(query.toLowerCase()) ||
      n.content.toLowerCase().includes(query.toLowerCase())
  );

  const openEditor = (note: NoteItem | null) => {
    setConflictBanner(false);
    if (note) {
      setIsNew(false);
      setEditing(note);
      setTitle(note.title);
      setContent(note.content);
      setEventId(note.eventId);
      setLoadedVersion(note.version);
    } else {
      setIsNew(true);
      setEditing(null);
      setTitle("");
      setContent("");
      setEventId("");
      setLoadedVersion(1);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await saveNote({
      id: editing?.id,
      title: title.trim(),
      content,
      eventId,
      expectedVersion: editing ? loadedVersion : undefined,
    });
    if (!res.ok && res.conflict) {
      // L08 / U08: Jangan timpa draf lokal pengguna secara diam-diam
      setConflictBanner(true);
      return;
    }
    setEditing(null);
    setIsNew(false);
  };

  const reloadLatestKeepDraftNotice = () => {
    if (!editing) return;
    const latest = state.notes.find((n) => n.id === editing.id);
    if (latest) {
      setTitle(latest.title);
      setContent(latest.content);
      setLoadedVersion(latest.version);
      setConflictBanner(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <SubHeader title="Catatan diskusi" onBack={() => setSubView("main")} />
        <button
          type="button"
          onClick={() => exportNotesPdf(state, query)}
          aria-label="Unduh PDF Catatan"
          className="h-9 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span>Unduh PDF</span>
        </button>
      </div>

      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari catatan..."
          className="w-full h-11 pl-10 pr-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm"
        />
      </div>

      <div className="space-y-2.5">
        {filtered.map((n) => (
          <div
            key={n.id}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-1.5"
          >
            <div className="flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => openEditor(n)}
                className="text-left flex-1 min-w-0"
              >
                <h2 className="text-sm font-semibold">{n.title}</h2>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2 mt-1">
                  {n.content}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-2">
                  Diubah {n.updatedAt.slice(0, 10)} · Versi {n.version}
                </p>
              </button>
              <button
                type="button"
                onClick={() => deleteNote(n.id)}
                aria-label={`Hapus catatan ${n.title}`}
                className="w-10 h-10 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--status-danger)] shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => openEditor(null)}
        className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        <span>Tulis catatan baru</span>
      </button>

      {(editing || isNew) && (
        <ModalDialog
          title={isNew ? "Catatan Baru" : "Sunting Catatan"}
          onClose={() => {
            setEditing(null);
            setIsNew(false);
          }}
        >
          <form onSubmit={handleSave} className="space-y-3">
            {conflictBanner && (
              <div
                role="alert"
                className="rounded-xl bg-[var(--status-warning-bg)] text-[var(--status-warning)] p-3 text-xs space-y-2"
              >
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> Data ini baru saja berubah.
                </p>
                <p>
                  Draf lokal kamu masih dipertahankan di bawah. Muat versi terbaru sebelum menyimpan agar tidak saling menimpa.
                </p>
                <button
                  type="button"
                  onClick={reloadLatestKeepDraftNotice}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/80 font-semibold"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Muat versi terbaru
                </button>
              </div>
            )}

            <input
              type="text"
              required
              placeholder="Judul catatan"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            <select
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            >
              <option value="">Umum (semua acara)</option>
              {state.events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.name}
                </option>
              ))}
            </select>
            <textarea
              rows={5}
              placeholder="Isi hasil diskusi..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />

            {editing && demoModeAllowed && !isLiveSupabase && (
              <button
                type="button"
                onClick={() => simulateRemoteNoteEdit(editing.id)}
                className="w-full h-9 rounded-xl border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]"
              >
                Simulasi edit dari perangkat pasangan (uji konflik versi U08)
              </button>
            )}

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
            >
              Simpan catatan
            </button>
          </form>
        </ModalDialog>
      )}
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { Download, ExternalLink, Link2, Plus, Trash2, Upload } from "lucide-react";
import { compressImageAndStripExif } from "@/lib/image-utils";
import { exportMoodboardPdf } from "@/lib/pdf-export";
import { InspirationItem } from "@/lib/types";
import { SubHeader } from "./LainnyaHub";
import { ModalDialog } from "./PersiapanScreen";
import { useWedding } from "./WeddingContext";

const MOOD_CATS = ["Semua", "Dekorasi", "Busana", "Seserahan", "Lainnya"] as const;

export function MoodboardScreen() {
  const { state, setSubView, addInspiration, deleteInspiration } = useWedding();
  const [catFilter, setCatFilter] = useState<string>("Semua");
  const [selectedItem, setSelectedItem] = useState<InspirationItem | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [kind, setKind] = useState<"image" | "link">("image");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<InspirationItem["category"]>("Dekorasi");
  const [externalUrl, setExternalUrl] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState("");
  const [uploadBlob, setUploadBlob] = useState<Blob | null>(null);
  const [sizeKb, setSizeKb] = useState<number>(0);
  const [note, setNote] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);

  const imageCount = state.inspirations.filter((i) => i.kind === "image").length;
  const filtered = state.inspirations.filter(
    (i) => catFilter === "Semua" || i.category === catFilter
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setErrorMsg(null);
      const compressed = await compressImageAndStripExif(file, 500 * 1024);
      setSizeKb(compressed.sizeKb);
      setUploadBlob(compressed.blob);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setImageDataUrl(reader.result);
        }
      };
      reader.readAsDataURL(compressed.blob);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memproses gambar.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (kind === "image" && !imageDataUrl) {
      setErrorMsg("Pilih berkas gambar terlebih dahulu.");
      return;
    }
    if (kind === "link" && !externalUrl.trim()) {
      setErrorMsg("Masukkan tautan inspirasi.");
      return;
    }
    const res = await addInspiration({
      kind,
      title: title.trim(),
      category,
      imageUrl: kind === "image" ? imageDataUrl : undefined,
      uploadBlob: kind === "image" && uploadBlob ? uploadBlob : undefined,
      externalUrl: kind === "link" ? externalUrl.trim() : undefined,
      sizeKb: kind === "image" ? sizeKb : undefined,
      note: note.trim(),
    });
    if (!res.ok) {
      setErrorMsg(res.error ?? "Gagal menambah inspirasi");
      return;
    }
    setTitle("");
    setExternalUrl("");
    setImageDataUrl("");
    setUploadBlob(null);
    setNote("");
    setErrorMsg(null);
    setShowAdd(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <SubHeader title="Moodboard" onBack={() => setSubView("main")} />
        <button
          type="button"
          disabled={pdfBusy}
          onClick={async () => {
            setPdfBusy(true);
            try {
              await exportMoodboardPdf(state, catFilter);
            } finally {
              setPdfBusy(false);
            }
          }}
          aria-label="Unduh PDF Moodboard"
          className="h-9 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60"
        >
          <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span>{pdfBusy ? "Menyiapkan..." : "Unduh PDF"}</span>
        </button>
      </div>

      {/* Indikator Kuota */}
      <div className="rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2.5 flex items-center justify-between text-xs">
        <span className="text-[var(--text-secondary)]">Kuota gambar terpakai</span>
        <span className="font-semibold tabular-nums">
          {imageCount} dari 30 gambar · Maks 500 KB/foto
        </span>
      </div>

      {/* Filter Kategori */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {MOOD_CATS.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCatFilter(cat)}
            className={`px-4 h-9 rounded-full text-xs font-semibold shrink-0 border transition-colors ${
              catFilter === cat
                ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-transparent"
                : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid 2 Kolom (Desktop 3 Kolom) */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-sm text-[var(--text-secondary)]">
          Belum ada inspirasi di kategori ini.
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedItem(item)}
              className="group text-left rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden flex flex-col"
            >
              {item.kind === "image" && item.imageUrl ? (
                <div className="aspect-square w-full overflow-hidden bg-[var(--bg-subtle)]">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                  />
                </div>
              ) : (
                <div className="aspect-square w-full bg-[var(--accent-soft)]/50 p-3 flex flex-col items-center justify-center text-center gap-2">
                  <Link2 className="w-6 h-6 text-[var(--accent-primary)]" />
                  <span className="text-xs font-semibold line-clamp-2">{item.title}</span>
                </div>
              )}
              <div className="p-2.5">
                <p className="text-xs font-semibold truncate">{item.title}</p>
                <p className="text-[11px] text-[var(--text-secondary)] truncate">{item.category}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          setErrorMsg(null);
          setShowAdd(true);
        }}
        className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        <span>Tambah inspirasi</span>
      </button>

      {/* Modal Detail & Hapus */}
      {selectedItem && (
        <ModalDialog title={selectedItem.title} onClose={() => setSelectedItem(null)}>
          <div className="space-y-3">
            {selectedItem.kind === "image" && selectedItem.imageUrl && (
              <img
                src={selectedItem.imageUrl}
                alt={selectedItem.title}
                className="w-full rounded-xl object-cover max-h-72"
              />
            )}
            <div className="text-xs text-[var(--text-secondary)]">
              Kategori: <strong>{selectedItem.category}</strong>
              {selectedItem.sizeKb ? ` · ${selectedItem.sizeKb} KB` : ""}
            </div>
            {selectedItem.note && <p className="text-sm">{selectedItem.note}</p>}
            {selectedItem.externalUrl && (
              <a
                href={selectedItem.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-11 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold flex items-center justify-center gap-2"
              >
                <span>Buka tautan inspirasi</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                deleteInspiration(selectedItem.id);
                setSelectedItem(null);
              }}
              className="w-full h-11 rounded-xl border border-[var(--status-danger)]/40 text-[var(--status-danger)] text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              <span>Hapus dari moodboard</span>
            </button>
          </div>
        </ModalDialog>
      )}

      {/* Modal Tambah Inspirasi */}
      {showAdd && (
        <ModalDialog title="Tambah Inspirasi" onClose={() => setShowAdd(false)}>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {(["image", "link"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={`h-10 rounded-xl text-xs font-semibold border ${
                    kind === k
                      ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-transparent"
                      : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                  }`}
                >
                  {k === "image" ? "Unggah Gambar" : "Simpan Tautan"}
                </button>
              ))}
            </div>
            <input
              type="text"
              required
              placeholder="Judul inspirasi"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as InspirationItem["category"])}
              className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            >
              <option value="Dekorasi">Dekorasi</option>
              <option value="Busana">Busana</option>
              <option value="Seserahan">Seserahan</option>
              <option value="Lainnya">Lainnya</option>
            </select>

            {kind === "image" ? (
              <label className="w-full h-24 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex flex-col items-center justify-center gap-1 cursor-pointer text-xs text-[var(--text-secondary)]">
                <Upload className="w-5 h-5 text-[var(--accent-primary)]" />
                <span>{imageDataUrl ? `Gambar siap (${sizeKb} KB)` : "Pilih JPG/PNG/WebP (maks 500 KB)"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            ) : (
              <input
                type="url"
                placeholder="https://..."
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
            )}

            <input
              type="text"
              placeholder="Keterangan singkat"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />

            {errorMsg && (
              <p role="alert" className="text-xs text-[var(--status-danger)] bg-[var(--status-danger-bg)] p-2.5 rounded-xl">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
            >
              Simpan inspirasi
            </button>
          </form>
        </ModalDialog>
      )}
    </div>
  );
}

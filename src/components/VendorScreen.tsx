"use client";

import React, { useState } from "react";
import {
  Archive,
  CheckCircle2,
  ChevronRight,
  Columns3,
  Download,
  ExternalLink,
  Phone,
  Plus,
  Store,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { getVendorFinancials } from "@/lib/calculations";
import { formatRupiah } from "@/lib/format";
import { exportVendorsPdf } from "@/lib/pdf-export";
import { STANDARD_CATEGORIES, VendorItem, VendorStatus } from "@/lib/types";
import { SubHeader } from "./LainnyaHub";
import { ModalDialog } from "./PersiapanScreen";
import { useWedding } from "./WeddingContext";

function isStandardCategory(cat: string): boolean {
  return (STANDARD_CATEGORIES as readonly string[]).includes(cat);
}

export function VendorScreen() {
  const { state, setSubView, addVendor, updateVendor, archiveOrDeleteVendor } = useWedding();

  const [viewMode, setViewMode] = useState<"list" | "compare">("list");
  const [categoryFilter, setCategoryFilter] = useState<string>("Semua");
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<VendorItem | null>(null);
  const [editCustomCat, setEditCustomCat] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);

  const [vName, setVName] = useState("");
  const [vCat, setVCat] = useState<string>("Venue");
  const [vCustomCat, setVCustomCat] = useState("");
  const [vPhone, setVPhone] = useState("");
  const [vLink, setVLink] = useState("");
  const [vStatus, setVStatus] = useState<VendorStatus>("Penjajakan");
  const [vQuoted, setVQuoted] = useState("");
  const [vDeal, setVDeal] = useState("");
  const [vPros, setVPros] = useState("");
  const [vCons, setVCons] = useState("");
  const [vNote, setVNote] = useState("");

  const customCategories = Array.from(
    new Set(
      state.vendors
        .filter((v) => !v.archived && !isStandardCategory(v.category) && v.category !== "Lainnya")
        .map((v) => v.category)
    )
  );
  const filterCategories = ["Semua", ...STANDARD_CATEGORIES, ...customCategories, "Lainnya"];

  const activeVendors = state.vendors.filter(
    (v) => !v.archived && (categoryFilter === "Semua" || v.category === categoryFilter)
  );
  const archivedVendors = state.vendors.filter((v) => v.archived);

  // Kandidat yang sedang dibandingkan (jika user belum memilih manual, ambil 3 vendor pertama)
  const effectiveCompareIds =
    compareIds.length > 0
      ? compareIds.filter((id) => activeVendors.some((v) => v.id === id))
      : activeVendors.slice(0, 3).map((v) => v.id);
  const comparedVendors = activeVendors.filter((v) => effectiveCompareIds.includes(v.id));

  const toggleCompareSelection = (id: string) => {
    setCompareIds((prev) => {
      const base = prev.length > 0 ? prev : effectiveCompareIds;
      if (base.includes(id)) {
        return base.filter((x) => x !== id);
      }
      if (base.length >= 3) {
        return [...base.slice(1), id];
      }
      return [...base, id];
    });
  };

  const openVendorDetail = (vendor: VendorItem) => {
    setSelectedVendor(vendor);
    setEditCustomCat(
      !isStandardCategory(vendor.category) && vendor.category !== "Lainnya"
        ? vendor.category
        : ""
    );
  };

  const handleSaveVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim()) return;
    const resolvedCategory =
      vCat === "Lainnya" ? vCustomCat.trim() || "Lainnya" : vCat;
    await addVendor({
      name: vName.trim(),
      category: resolvedCategory,
      phone: vPhone.trim(),
      link: vLink.trim(),
      eventId: "shared",
      status: vStatus,
      quotedAmount: vQuoted ? parseInt(vQuoted, 10) : null,
      dealAmount: vDeal ? parseInt(vDeal, 10) : null,
      pros: vPros.trim(),
      cons: vCons.trim(),
      budgetItemId: null,
      note: vNote.trim(),
    });
    setVName("");
    setVCustomCat("");
    setVPhone("");
    setVLink("");
    setVQuoted("");
    setVDeal("");
    setVPros("");
    setVCons("");
    setVNote("");
    setShowAddModal(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <SubHeader title="Vendor saya" onBack={() => setSubView("main")} />
        <div className="inline-flex p-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)] shrink-0">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`px-3 h-8 rounded-full text-xs font-semibold transition-colors ${
              viewMode === "list"
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                : "text-[var(--text-secondary)]"
            }`}
          >
            Daftar
          </button>
          <button
            type="button"
            onClick={() => setViewMode("compare")}
            className={`px-3 h-8 rounded-full text-xs font-semibold flex items-center gap-1 transition-colors ${
              viewMode === "compare"
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                : "text-[var(--text-secondary)]"
            }`}
          >
            <Columns3 className="w-3.5 h-3.5" />
            <span>Bandingkan</span>
          </button>
        </div>
      </div>

      {/* Filter Chip Kategori */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {filterCategories.map((cat) => {
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-4 h-9 rounded-full text-xs font-semibold shrink-0 border transition-colors ${
                active
                  ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-transparent"
                  : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2 px-1">
        <span className="text-xs text-[var(--text-secondary)]">
          {activeVendors.length} vendor aktif ({categoryFilter})
        </span>
        <button
          type="button"
          onClick={() => exportVendorsPdf(state, categoryFilter)}
          aria-label="Unduh PDF Vendor"
          className="h-9 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span>Unduh PDF</span>
        </button>
      </div>

      {/* MODE 1: DAFTAR VENDOR (F07) */}
      {viewMode === "list" && (
        <>
          {activeVendors.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-sm text-[var(--text-secondary)]">
              Belum ada vendor di kategori ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {activeVendors.map((vendor) => {
                const fin = getVendorFinancials(
                  vendor.id,
                  state.budgetItems,
                  state.payments,
                  vendor.dealAmount
                );
                return (
                  <button
                    key={vendor.id}
                    type="button"
                    onClick={() => setSelectedVendor(vendor)}
                    className="w-full text-left rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden hover:border-[var(--accent-primary)]/40 transition-colors"
                  >
                    {vendor.imageUrl ? (
                      <img
                        src={vendor.imageUrl}
                        alt={vendor.name}
                        className="w-full h-36 object-cover"
                      />
                    ) : (
                      <div className="w-full h-24 bg-[var(--bg-subtle)] flex items-center justify-center">
                        <Store className="w-7 h-7 text-[var(--accent-primary)]/60" />
                      </div>
                    )}
                    <div className="p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h2 className="text-base font-semibold">{vendor.name}</h2>
                          <p className="text-xs text-[var(--text-secondary)]">{vendor.category}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                              vendor.status === "Deal"
                                ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                                : vendor.status === "Batal"
                                ? "bg-[var(--status-danger-bg)] text-[var(--status-danger)]"
                                : "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                            }`}
                          >
                            {vendor.status}
                          </span>
                          <ChevronRight className="w-4 h-4 text-[var(--text-secondary)]" />
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs pt-1 border-t border-[var(--border-subtle)] tabular-nums">
                        <span className="text-[var(--text-secondary)]">
                          {fin.deal > 0
                            ? `Nilai deal ${formatRupiah(fin.deal)}`
                            : vendor.quotedAmount
                            ? `Penawaran ${formatRupiah(vendor.quotedAmount)}`
                            : "Belum ada penawaran"}
                        </span>
                        {fin.deal > 0 && (
                          <span className="font-semibold text-[var(--text-primary)]">
                            Sisa {formatRupiah(fin.remaining)}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {archivedVendors.length > 0 && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2">
              <h3 className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                Diarsipkan ({archivedVendors.length})
              </h3>
              {archivedVendors.map((v) => (
                <div key={v.id} className="flex items-center justify-between text-xs py-1">
                  <span>
                    {v.name} ({v.category})
                  </span>
                  <button
                    type="button"
                    onClick={() => updateVendor({ ...v, archived: false })}
                    className="text-[var(--accent-primary)] underline"
                  >
                    Aktifkan lagi
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* MODE 2: PERBANDINGAN VENDOR (F32) */}
      {viewMode === "compare" && (
        <div className="space-y-4">
          {activeVendors.length < 2 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-sm text-[var(--text-secondary)]">
              Tambahkan minimal 2 vendor pada kategori ini untuk membandingkannya secara berdampingan.
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 space-y-2">
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  Pilih hingga 3 vendor untuk dibandingkan ({comparedVendors.length}/3):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeVendors.map((v) => {
                    const checked = effectiveCompareIds.includes(v.id);
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => toggleCompareSelection(v.id)}
                        className={`px-3 h-8 rounded-full text-xs font-medium border transition-colors ${
                          checked
                            ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-transparent"
                            : "bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
                        }`}
                      >
                        {v.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {comparedVendors.map((v) => {
                  const displayPrice = v.dealAmount ?? v.quotedAmount;
                  return (
                    <div
                      key={v.id}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-semibold">{v.name}</h3>
                            <p className="text-xs text-[var(--text-secondary)]">{v.category}</p>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              v.status === "Deal"
                                ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                                : "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                            }`}
                          >
                            {v.status}
                          </span>
                        </div>

                        <div className="p-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            {v.dealAmount ? "Nilai Deal" : "Harga Penawaran"}
                          </div>
                          <div className="text-sm font-bold tabular-nums mt-0.5">
                            {displayPrice ? formatRupiah(displayPrice) : "Belum diisi"}
                          </div>
                        </div>

                        <div className="space-y-1.5 text-xs">
                          <div className="flex items-start gap-1.5">
                            <ThumbsUp className="w-3.5 h-3.5 text-[var(--status-success)] shrink-0 mt-0.5" />
                            <span>
                              <strong>Kelebihan:</strong> {v.pros || "-"}
                            </span>
                          </div>
                          <div className="flex items-start gap-1.5">
                            <ThumbsDown className="w-3.5 h-3.5 text-[var(--status-warning)] shrink-0 mt-0.5" />
                            <span>
                              <strong>Catatan/Kurang:</strong> {v.cons || "-"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openVendorDetail(v)}
                          className="flex-1 h-9 rounded-xl border border-[var(--border-subtle)] text-xs font-medium"
                        >
                          Edit detail
                        </button>
                        {v.status !== "Deal" && (
                          <button
                            type="button"
                            onClick={() =>
                              updateVendor({
                                ...v,
                                status: "Deal",
                                dealAmount: v.dealAmount ?? v.quotedAmount,
                              })
                            }
                            className="flex-1 h-9 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold flex items-center justify-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Jadikan Deal</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setShowAddModal(true)}
        className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        <span>Tambah vendor</span>
      </button>

      {/* Modal Detail & Edit Vendor */}
      {selectedVendor && (
        <ModalDialog title={selectedVendor.name} onClose={() => setSelectedVendor(null)}>
          {(() => {
            const fin = getVendorFinancials(
              selectedVendor.id,
              state.budgetItems,
              state.payments,
              selectedVendor.dealAmount
            );
            const hasTx = state.payments.some((p) => p.vendorId === selectedVendor.id);
            return (
              <div className="space-y-3.5 text-sm">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                      Kategori vendor
                    </label>
                    <select
                      aria-label="Ubah kategori vendor"
                      value={isStandardCategory(selectedVendor.category) ? selectedVendor.category : "Lainnya"}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "Lainnya") {
                          setSelectedVendor({
                            ...selectedVendor,
                            category: editCustomCat.trim() || "Lainnya",
                          });
                        } else {
                          setSelectedVendor({ ...selectedVendor, category: val });
                        }
                      }}
                      className="w-full h-9 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs font-semibold"
                    >
                      {STANDARD_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                      <option value="Lainnya">Lainnya (isi manual)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                      Status
                    </label>
                    <select
                      aria-label="Ubah status vendor"
                      value={selectedVendor.status}
                      onChange={(e) => {
                        const nextStatus = e.target.value as VendorStatus;
                        const updated = {
                          ...selectedVendor,
                          status: nextStatus,
                          dealAmount:
                            nextStatus === "Deal"
                              ? selectedVendor.dealAmount ?? selectedVendor.quotedAmount
                              : selectedVendor.dealAmount,
                        };
                        setSelectedVendor(updated);
                      }}
                      className="w-full h-9 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs font-semibold"
                    >
                      <option value="Penjajakan">Penjajakan</option>
                      <option value="Deal">Deal</option>
                      <option value="Batal">Batal</option>
                    </select>
                  </div>
                </div>

                {!isStandardCategory(selectedVendor.category) && (
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                      Nama kategori manual
                    </label>
                    <input
                      type="text"
                      placeholder="Mis. MUA, MC & Hiburan, Wedding Organizer"
                      value={editCustomCat}
                      onChange={(e) => {
                        const next = e.target.value;
                        setEditCustomCat(next);
                        setSelectedVendor({
                          ...selectedVendor,
                          category: next.trim() || "Lainnya",
                        });
                      }}
                      className="w-full h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs"
                    />
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 text-center p-3 rounded-xl bg-[var(--bg-subtle)] tabular-nums">
                  <div>
                    <div className="text-[11px] text-[var(--text-secondary)]">Deal</div>
                    <div className="text-xs font-bold mt-0.5">{formatRupiah(fin.deal)}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--text-secondary)]">Terbayar</div>
                    <div className="text-xs font-bold mt-0.5">{formatRupiah(fin.paid)}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--text-secondary)]">Sisa</div>
                    <div className="text-xs font-bold mt-0.5">{formatRupiah(fin.remaining)}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                      Penawaran (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={selectedVendor.quotedAmount ?? ""}
                      onChange={(e) =>
                        setSelectedVendor({
                          ...selectedVendor,
                          quotedAmount: e.target.value ? parseInt(e.target.value, 10) : null,
                        })
                      }
                      className="w-full h-10 px-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                      Nilai Deal (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={selectedVendor.dealAmount ?? ""}
                      onChange={(e) =>
                        setSelectedVendor({
                          ...selectedVendor,
                          dealAmount: e.target.value ? parseInt(e.target.value, 10) : null,
                        })
                      }
                      className="w-full h-10 px-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Kelebihan (untuk perbandingan)
                  </label>
                  <input
                    type="text"
                    value={selectedVendor.pros}
                    onChange={(e) =>
                      setSelectedVendor({ ...selectedVendor, pros: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Kekurangan / catatan pembanding
                  </label>
                  <input
                    type="text"
                    value={selectedVendor.cons}
                    onChange={(e) =>
                      setSelectedVendor({ ...selectedVendor, cons: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs"
                  />
                </div>

                <div className="space-y-1.5 text-xs">
                  {selectedVendor.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-[var(--accent-primary)]" />
                      <span>{selectedVendor.phone}</span>
                    </div>
                  )}
                  {selectedVendor.link && (
                    <div className="flex items-center gap-2">
                      <ExternalLink className="w-4 h-4 text-[var(--accent-primary)]" />
                      <span className="truncate">{selectedVendor.link}</span>
                    </div>
                  )}
                  {selectedVendor.note && (
                    <p className="text-[var(--text-secondary)] leading-relaxed">
                      {selectedVendor.note}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    await updateVendor(selectedVendor);
                    setSelectedVendor(null);
                  }}
                  className="w-full h-11 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold"
                >
                  Simpan perubahan vendor
                </button>

                <button
                  type="button"
                  onClick={() => {
                    archiveOrDeleteVendor(selectedVendor.id);
                    setSelectedVendor(null);
                  }}
                  className="w-full h-10 rounded-xl border border-[var(--status-danger)]/40 text-[var(--status-danger)] text-xs font-semibold flex items-center justify-center gap-2"
                >
                  {hasTx ? <Archive className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
                  <span>
                    {hasTx ? "Arsipkan vendor (histori bayar tetap ada)" : "Hapus vendor"}
                  </span>
                </button>
              </div>
            );
          })()}
        </ModalDialog>
      )}

      {/* Modal Tambah Vendor */}
      {showAddModal && (
        <ModalDialog title="Tambah Vendor" onClose={() => setShowAddModal(false)}>
          <form onSubmit={handleSaveVendor} className="space-y-3">
            <input
              type="text"
              required
              placeholder="Nama vendor"
              value={vName}
              onChange={(e) => setVName(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                aria-label="Kategori vendor baru"
                value={vCat}
                onChange={(e) => setVCat(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              >
                {STANDARD_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="Lainnya">Lainnya (isi manual)</option>
              </select>
              <select
                aria-label="Status vendor baru"
                value={vStatus}
                onChange={(e) => setVStatus(e.target.value as VendorStatus)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              >
                <option value="Penjajakan">Penjajakan</option>
                <option value="Deal">Deal</option>
                <option value="Batal">Batal</option>
              </select>
            </div>
            {vCat === "Lainnya" && (
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Kategori vendor manual
                </label>
                <input
                  type="text"
                  placeholder="Mis. MUA, MC & Hiburan, Wedding Organizer, Souvenir"
                  value={vCustomCat}
                  onChange={(e) => setVCustomCat(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                min="0"
                placeholder="Penawaran (Rp)"
                value={vQuoted}
                onChange={(e) => setVQuoted(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
              />
              <input
                type="number"
                min="0"
                placeholder="Nilai deal (Rp)"
                value={vDeal}
                onChange={(e) => setVDeal(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="tel"
                placeholder="No. kontak"
                value={vPhone}
                onChange={(e) => setVPhone(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
              <input
                type="url"
                placeholder="Tautan IG / web"
                value={vLink}
                onChange={(e) => setVLink(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="Kelebihan (opsional, untuk perbandingan)"
              value={vPros}
              onChange={(e) => setVPros(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            <input
              type="text"
              placeholder="Kekurangan / syarat khusus (opsional)"
              value={vCons}
              onChange={(e) => setVCons(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            <textarea
              rows={2}
              placeholder="Catatan tambahan"
              value={vNote}
              onChange={(e) => setVNote(e.target.value)}
              className="w-full p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
            >
              Simpan vendor
            </button>
          </form>
        </ModalDialog>
      )}
    </div>
  );
}

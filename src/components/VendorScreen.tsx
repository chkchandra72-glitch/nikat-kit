"use client";

import React, { useState } from "react";
import { Archive, ChevronRight, ExternalLink, Phone, Plus, Store, Trash2 } from "lucide-react";
import { getVendorFinancials } from "@/lib/calculations";
import { formatRupiah } from "@/lib/format";
import { VendorItem, VendorStatus } from "@/lib/types";
import { SubHeader } from "./LainnyaHub";
import { ModalDialog } from "./PersiapanScreen";
import { useWedding } from "./WeddingContext";

const CATEGORIES = ["Semua", "Venue", "Katering", "Dekorasi", "Busana", "Dokumentasi", "Lainnya"] as const;

export function VendorScreen() {
  const { state, setSubView, addVendor, updateVendor, archiveOrDeleteVendor } = useWedding();

  const [categoryFilter, setCategoryFilter] = useState<string>("Semua");
  const [selectedVendor, setSelectedVendor] = useState<VendorItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const [vName, setVName] = useState("");
  const [vCat, setVCat] = useState<VendorItem["category"]>("Venue");
  const [vPhone, setVPhone] = useState("");
  const [vLink, setVLink] = useState("");
  const [vStatus, setVStatus] = useState<VendorStatus>("Penjajakan");
  const [vDeal, setVDeal] = useState("");
  const [vNote, setVNote] = useState("");

  const activeVendors = state.vendors.filter(
    (v) => !v.archived && (categoryFilter === "Semua" || v.category === categoryFilter)
  );
  const archivedVendors = state.vendors.filter((v) => v.archived);

  const handleSaveVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim()) return;
    addVendor({
      name: vName.trim(),
      category: vCat,
      phone: vPhone.trim(),
      link: vLink.trim(),
      eventId: "shared",
      status: vStatus,
      dealAmount: vDeal ? parseInt(vDeal, 10) : null,
      budgetItemId: null,
      note: vNote.trim(),
    });
    setVName("");
    setVPhone("");
    setVLink("");
    setVDeal("");
    setVNote("");
    setShowAddModal(false);
  };

  return (
    <div className="space-y-4">
      <SubHeader title="Vendor saya" onBack={() => setSubView("main")} />

      {/* Filter Chip Kategori */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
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

      {/* Daftar Kartu Vendor */}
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
                      {fin.deal > 0 ? `Nilai deal ${formatRupiah(fin.deal)}` : "Belum ada nilai deal"}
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
              <span>{v.name} ({v.category})</span>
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

      <button
        type="button"
        onClick={() => setShowAddModal(true)}
        className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        <span>Tambah vendor</span>
      </button>

      {/* Modal Detail Vendor */}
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
              <div className="space-y-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--text-secondary)]">{selectedVendor.category}</span>
                  <select
                    aria-label="Ubah status vendor"
                    value={selectedVendor.status}
                    onChange={(e) => {
                      const updated = { ...selectedVendor, status: e.target.value as VendorStatus };
                      updateVendor(updated);
                      setSelectedVendor(updated);
                    }}
                    className="h-9 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs font-semibold"
                  >
                    <option value="Penjajakan">Penjajakan</option>
                    <option value="Deal">Deal</option>
                    <option value="Batal">Batal</option>
                  </select>
                </div>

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

                <div className="space-y-2 text-xs">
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
                  onClick={() => {
                    archiveOrDeleteVendor(selectedVendor.id);
                    setSelectedVendor(null);
                  }}
                  className="w-full h-11 rounded-xl border border-[var(--status-danger)]/40 text-[var(--status-danger)] text-xs font-semibold flex items-center justify-center gap-2"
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
                value={vCat}
                onChange={(e) => setVCat(e.target.value as VendorItem["category"])}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              >
                <option value="Venue">Venue</option>
                <option value="Katering">Katering</option>
                <option value="Dekorasi">Dekorasi</option>
                <option value="Busana">Busana</option>
                <option value="Dokumentasi">Dokumentasi</option>
                <option value="Lainnya">Lainnya</option>
              </select>
              <select
                value={vStatus}
                onChange={(e) => setVStatus(e.target.value as VendorStatus)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              >
                <option value="Penjajakan">Penjajakan</option>
                <option value="Deal">Deal</option>
                <option value="Batal">Batal</option>
              </select>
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
                type="number"
                min="0"
                placeholder="Nilai deal (Rp)"
                value={vDeal}
                onChange={(e) => setVDeal(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
              />
            </div>
            <input
              type="url"
              placeholder="Tautan profil / IG (opsional)"
              value={vLink}
              onChange={(e) => setVLink(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            <textarea
              rows={2}
              placeholder="Catatan penawaran"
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

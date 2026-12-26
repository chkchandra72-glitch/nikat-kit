"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Download,
  Pencil,
  PiggyBank,
  Plus,
  Receipt,
  Trash2,
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { calculateFinancialSummary, getBudgetItemPaid } from "@/lib/calculations";
import { exportFinanceReportXlsx } from "@/lib/export-utils";
import { exportFinancePdf } from "@/lib/pdf-export";
import { formatRupiah, formatRupiahShort, formatTanggalID } from "@/lib/format";
import { BudgetItem, KeuanganSubTab, STANDARD_CATEGORIES } from "@/lib/types";
import { ModalDialog } from "./PersiapanScreen";
import { useWedding } from "./WeddingContext";

function isStandardCategory(cat: string): boolean {
  return (STANDARD_CATEGORIES as readonly string[]).includes(cat);
}

export function KeuanganScreen() {
  const {
    state,
    keuanganTab,
    setKeuanganTab,
    setActivePlan,
    setBudgetCap,
    addBudgetItem,
    updateBudgetItem,
    deleteBudgetItem,
    recordPayment,
    addSavingsEntry,
    updateSavingsGoal,
  } = useWedding();

  const fin = calculateFinancialSummary(state);

  // Payment modal
  const [showPayModal, setShowPayModal] = useState(false);
  const [payBudgetId, setPayBudgetId] = useState(state.budgetItems[0]?.id ?? "");
  const [payTitle, setPayTitle] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(state.simulatedToday);
  const [paySource, setPaySource] = useState<"savings" | "other">("savings");
  const [payError, setPayError] = useState<string | null>(null);
  const [payKey, setPayKey] = useState(() => `k-${Date.now()}`);

  // Budget item add / edit / delete modals
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<BudgetItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<BudgetItem | null>(null);
  const [itemName, setItemName] = useState("");
  const [itemCategory, setItemCategory] = useState<string>("Lainnya");
  const [itemCustomCategory, setItemCustomCategory] = useState("");
  const [itemEventId, setItemEventId] = useState("shared");
  const [itemVendorId, setItemVendorId] = useState("");
  const [itemPlanA, setItemPlanA] = useState("");
  const [itemPlanB, setItemPlanB] = useState("");
  const [itemAgreed, setItemAgreed] = useState("");
  const [itemBusy, setItemBusy] = useState(false);
  const [itemError, setItemError] = useState<string | null>(null);

  // Edit cap modal
  const [showCapModal, setShowCapModal] = useState(false);
  const [capInput, setCapInput] = useState(String(state.budgetCap));

  // Savings modal
  const [showSavModal, setShowSavModal] = useState(false);
  const [savType, setSavType] = useState<"deposit" | "withdrawal">("deposit");
  const [savAmount, setSavAmount] = useState("");
  const [savNote, setSavNote] = useState("");
  const [showSavGoalModal, setShowSavGoalModal] = useState(false);
  const [goalTarget, setGoalTarget] = useState(String(state.savingsTarget));
  const [goalDate, setGoalDate] = useState(state.savingsTargetDate);

  // Laporan filters
  const [repEvent, setRepEvent] = useState("all");
  const [repCat, setRepCat] = useState("all");

  const tabs: { id: KeuanganSubTab; label: string }[] = [
    { id: "anggaran", label: "Anggaran" },
    { id: "bayar", label: "Bayar" },
    { id: "tabungan", label: "Tabungan" },
    { id: "laporan", label: "Laporan" },
  ];

  // Hitung segmen donat berdasarkan target anggaran
  const chartColors = [
    "var(--chart-1)",
    "var(--chart-2)",
    "#7A9889",
    "#A8B8AF",
    "#C4A77D",
    "#5B7B70",
  ];
  const rawSegments = fin.categoryBreakdown.map((c, idx) => ({
    label: c.category,
    amount: c.projected,
    pct: fin.pagu > 0 ? Math.round((c.projected / fin.pagu) * 100) : 0,
    color: chartColors[idx % chartColors.length],
  }));

  if (fin.remainingBudgetCap > 0) {
    rawSegments.push({
      label: "Sisa anggaran",
      amount: fin.remainingBudgetCap,
      pct: Math.round((fin.remainingBudgetCap / fin.pagu) * 100),
      color: "var(--chart-3)",
    });
  }

  const openAddItemModal = () => {
    setEditingItem(null);
    setItemName("");
    setItemCategory("Venue");
    setItemCustomCategory("");
    setItemEventId("shared");
    setItemVendorId("");
    setItemPlanA("");
    setItemPlanB("");
    setItemAgreed("");
    setItemError(null);
    setShowItemModal(true);
  };

  const openEditItemModal = (item: BudgetItem) => {
    setEditingItem(item);
    setItemName(item.name);
    if (isStandardCategory(item.category)) {
      setItemCategory(item.category);
      setItemCustomCategory("");
    } else {
      setItemCategory("Lainnya");
      setItemCustomCategory(item.category === "Lainnya" ? "" : item.category);
    }
    setItemEventId(item.eventId || "shared");
    setItemVendorId(item.vendorId ?? "");
    setItemPlanA(item.planA !== null ? String(item.planA) : "");
    setItemPlanB(item.planB !== null ? String(item.planB) : "");
    setItemAgreed(item.agreedAmount !== null ? String(item.agreedAmount) : "");
    setItemError(null);
    setShowItemModal(true);
  };

  const handleSaveBudgetItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) {
      setItemError("Nama pos biaya wajib diisi.");
      return;
    }
    const resolvedCategory =
      itemCategory === "Lainnya"
        ? itemCustomCategory.trim() || "Lainnya"
        : itemCategory;
    const parseOptNum = (val: string) => {
      if (!val.trim()) return null;
      const num = parseInt(val, 10);
      return Number.isFinite(num) && num >= 0 ? num : null;
    };

    setItemBusy(true);
    setItemError(null);
    try {
      const payload = {
        name: itemName.trim(),
        category: resolvedCategory,
        eventId: itemEventId || "shared",
        planA: parseOptNum(itemPlanA),
        planB: parseOptNum(itemPlanB),
        agreedAmount: parseOptNum(itemAgreed),
        vendorId: itemVendorId || null,
      };
      const res = editingItem
        ? await updateBudgetItem({ ...editingItem, ...payload })
        : await addBudgetItem(payload);
      if (!res.ok) {
        setItemError(res.error || "Gagal menyimpan pos biaya.");
        return;
      }
      setEditingItem(null);
      setItemName("");
      setItemPlanA("");
      setItemPlanB("");
      setItemAgreed("");
      setShowItemModal(false);
    } finally {
      setItemBusy(false);
    }
  };

  const openPaymentModal = (presetBudgetId?: string, presetTitle?: string, presetAmount?: number) => {
    setPayBudgetId(presetBudgetId ?? state.budgetItems[0]?.id ?? "");
    setPayTitle(presetTitle ?? "");
    setPayAmount(presetAmount ? String(presetAmount) : "");
    setPayDate(state.simulatedToday);
    setPayError(null);
    setPayKey(`pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    setShowPayModal(true);
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveBudgetId = payBudgetId || state.budgetItems[0]?.id || "";
    if (!effectiveBudgetId) {
      setPayError("Pilih atau buat pos biaya terlebih dahulu.");
      return;
    }
    const numeric = parseInt(payAmount, 10);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setPayError("Nominal harus berupa angka bulat positif.");
      return;
    }
    const linkedBudget = state.budgetItems.find((b) => b.id === effectiveBudgetId);
    const matchingInstallment = state.installments.find(
      (i) => i.budgetItemId === effectiveBudgetId && i.amount - i.paidAmount > 0
    );
    const res = await recordPayment({
      budgetItemId: effectiveBudgetId,
      vendorId: linkedBudget?.vendorId ?? null,
      installmentId: matchingInstallment?.id ?? null,
      title: payTitle.trim() || `Pembayaran ${linkedBudget?.name ?? "acara"}`,
      amount: numeric,
      paidAt: payDate,
      source: paySource,
      idempotencyKey: payKey,
    });
    if (!res.ok) {
      setPayError(res.error ?? "Gagal mencatat pembayaran.");
      return;
    }
    setShowPayModal(false);
  };

  const filteredReportPayments = state.payments.filter((p) => {
    const b = state.budgetItems.find((item) => item.id === p.budgetItemId);
    if (repEvent !== "all" && b && b.eventId !== repEvent) return false;
    if (repCat !== "all" && b && b.category !== repCat) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-serif-display text-[30px] leading-tight font-semibold">
          Keuangan
        </h1>
        <button
          type="button"
          onClick={() => {
            setCapInput(String(state.budgetCap));
            setShowCapModal(true);
          }}
          className="text-xs font-semibold px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] tabular-nums"
        >
          Anggaran {formatRupiahShort(fin.pagu)}
        </button>
      </div>

      {/* Segmented Tabs: Anggaran | Bayar | Tabungan | Laporan */}
      <div
        role="tablist"
        aria-label="Bagian keuangan"
        className="grid grid-cols-4 gap-1 p-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
      >
        {tabs.map((t) => {
          const active = keuanganTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setKeuanganTab(t.id)}
              className={`h-10 rounded-full text-xs font-semibold transition-colors ${
                active
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {fin.isOverBudget && (
        <div
          role="alert"
          className="rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger)] px-4 py-3 text-xs font-medium flex items-start gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Proyeksi biaya ({formatRupiah(fin.projectedTotal)}) melebihi target anggaran sebesar{" "}
            {formatRupiah(Math.abs(fin.remainingBudgetCap))}.
          </span>
        </div>
      )}

      {/* TAB 1: ANGGARAN & PLAN A/B (F04, F05) */}
      {keuanganTab === "anggaran" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Diagram Donat Recharts Berlabel */}
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col items-center">
              <div className="relative w-48 h-48 flex items-center justify-center">
                {rawSegments.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={rawSegments}
                        dataKey="amount"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={56}
                        outerRadius={80}
                        startAngle={90}
                        endAngle={-270}
                        stroke="none"
                        isAnimationActive={false}
                      >
                        {rawSegments.map((seg, i) => (
                          <Cell key={`${seg.label}-${i}`} fill={seg.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val) => formatRupiahShort(Number(val ?? 0))}
                        contentStyle={{
                          borderRadius: "12px",
                          fontSize: "12px",
                          border: "1px solid var(--border-subtle)",
                          backgroundColor: "var(--bg-surface)",
                          color: "var(--text-primary)",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-36 h-36 rounded-full border-[18px] border-[var(--bg-subtle)]" />
                )}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                  <span className="text-[11px] text-[var(--text-secondary)]">Proyeksi</span>
                  <span className="text-lg font-bold tabular-nums leading-tight">
                    {formatRupiahShort(fin.projectedTotal)}
                  </span>
                </div>
              </div>

              {/* Legenda berlabel + persentase */}
              <ul className="w-full space-y-2 mt-4">
                {rawSegments.map((seg) => (
                  <li key={seg.label} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="font-medium">{seg.label}</span>
                      <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                        ({seg.pct}%)
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatRupiahShort(seg.amount)}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Toggle Plan A / Plan B (tidak mengubah DP) */}
              <div className="w-full grid grid-cols-2 gap-2 mt-5 p-1 rounded-xl bg-[var(--bg-subtle)]">
                {(["A", "B"] as const).map((plan) => {
                  const active = state.activePlan === plan;
                  const est = plan === "A" ? fin.totalPlanA : fin.totalPlanB;
                  return (
                    <button
                      key={plan}
                      type="button"
                      onClick={() => setActivePlan(plan)}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      <div>Plan {plan}</div>
                      <div className="text-[11px] opacity-90 tabular-nums">
                        Est. {formatRupiahShort(est)}
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] text-center mt-2">
                Selisih Plan A vs B: {formatRupiah(Math.abs(fin.totalPlanB - fin.totalPlanA))} · Pergantian rencana tidak mengubah DP/kontrak.
              </p>
            </section>

            {/* Ringkasan 4 Angka Kunci + Daftar Pos Biaya */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <MetricBox label="Estimasi Plan aktif" value={formatRupiah(fin.activeEstimateTotal)} />
                <MetricBox label="Terbayar (aktual)" value={formatRupiah(fin.totalPaid)} />
                <MetricBox label="Sisa tagihan" value={formatRupiah(fin.remainingBill)} />
                <MetricBox
                  label="Sisa anggaran"
                  value={formatRupiah(fin.remainingBudgetCap)}
                  danger={fin.isOverBudget}
                />
              </div>

              <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold">Rincian pos biaya</h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => exportFinancePdf(state, repEvent, repCat)}
                      aria-label="Unduh PDF Anggaran"
                      className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      <span>PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={openAddItemModal}
                      className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                    >
                      + Pos biaya
                    </button>
                  </div>
                </div>
                {state.budgetItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-5 text-center space-y-2.5">
                    <p className="text-xs text-[var(--text-secondary)]">
                      Belum ada rincian pos biaya. Tambahkan venue, katering, dokumentasi, atau kebutuhan lainnya.
                    </p>
                    <button
                      type="button"
                      onClick={openAddItemModal}
                      className="px-3.5 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] text-xs font-semibold"
                    >
                      + Tambah pos biaya pertama
                    </button>
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {state.budgetItems.map((item) => {
                      const paid = getBudgetItemPaid(item.id, state.payments);
                      const est = state.activePlan === "A" ? item.planA : item.planB;
                      const missingEst = est === null;
                      const linkedVendor = item.vendorId
                        ? state.vendors.find((v) => v.id === item.vendorId)
                        : null;
                      const eventName =
                        item.eventId === "shared"
                          ? "Biaya bersama"
                          : state.events.find((e) => e.id === item.eventId)?.name ?? "Per acara";
                      return (
                        <li key={item.id} className="py-3 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => openEditItemModal(item)}
                              className="text-left flex-1 min-w-0 hover:opacity-80 transition-opacity"
                            >
                              <p className="text-sm font-medium truncate">{item.name}</p>
                              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                                {item.category} · {eventName}
                                {linkedVendor ? ` · ${linkedVendor.name}` : ""}
                              </p>
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              <div className="text-right tabular-nums mr-1">
                                {item.agreedAmount !== null ? (
                                  <span className="text-xs font-bold text-[var(--accent-primary)]">
                                    Deal {formatRupiah(item.agreedAmount)}
                                  </span>
                                ) : missingEst ? (
                                  <span className="text-xs font-medium text-[var(--status-warning)]">
                                    Belum diestimasi
                                  </span>
                                ) : (
                                  <span className="text-xs font-semibold">
                                    Est. {formatRupiah(est ?? 0)}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => openEditItemModal(item)}
                                aria-label={`Edit pos biaya ${item.name}`}
                                title="Edit pos biaya"
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingItem(item)}
                                aria-label={`Hapus pos biaya ${item.name}`}
                                title="Hapus pos biaya"
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger)]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] tabular-nums">
                            <span>
                              A: {item.planA !== null ? formatRupiahShort(item.planA) : "-"} · B:{" "}
                              {item.planB !== null ? formatRupiahShort(item.planB) : "-"}
                            </span>
                            <span>Terbayar: {formatRupiah(paid)}</span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openPaymentModal()}
            className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Catat pembayaran</span>
          </button>
        </div>
      )}

      {/* TAB 2: JADWAL TAGIHAN & TRANSAKSI AKTUAL (F08) */}
      {keuanganTab === "bayar" && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
            <h2 className="text-sm font-semibold">Jadwal tagihan</h2>
            <ul className="divide-y divide-[var(--border-subtle)]">
              {state.installments.map((inst) => {
                const remaining = Math.max(0, inst.amount - inst.paidAmount);
                const isPaid = remaining === 0;
                return (
                  <li key={inst.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">{inst.title}</p>
                      <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                        Jatuh tempo {formatTanggalID(inst.dueDate)} · Total {formatRupiah(inst.amount)}
                      </p>
                      <p className="text-xs font-semibold tabular-nums mt-0.5">
                        {isPaid ? (
                          <span className="text-[var(--status-success)]">Lunas</span>
                        ) : (
                          <span>Sisa {formatRupiah(remaining)}</span>
                        )}
                      </p>
                    </div>
                    {!isPaid && (
                      <button
                        type="button"
                        onClick={() => openPaymentModal(inst.budgetItemId, inst.title, remaining)}
                        className="px-3.5 h-10 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-xs font-semibold shrink-0"
                      >
                        Bayar
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
            <h2 className="text-sm font-semibold">Riwayat pembayaran aktual</h2>
            {state.payments.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">Belum ada pembayaran tercatat.</p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {state.payments.map((p) => (
                  <li key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">{p.title}</p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {formatTanggalID(p.paidAt)} ·{" "}
                        {p.source === "savings" ? "Sumber: Tabungan" : "Sumber: Dana Lain"}
                      </p>
                    </div>
                    <span className="text-sm font-bold tabular-nums">{formatRupiah(p.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <button
            type="button"
            onClick={() => openPaymentModal()}
            className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Catat pembayaran</span>
          </button>
        </div>
      )}

      {/* TAB 3: TABUNGAN (F06) */}
      {keuanganTab === "tabungan" && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PiggyBank className="w-5 h-5 text-[var(--accent-primary)]" />
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Saldo tabungan saat ini
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setGoalTarget(String(state.savingsTarget));
                  setGoalDate(state.savingsTargetDate);
                  setShowSavGoalModal(true);
                }}
                className="text-xs font-semibold text-[var(--accent-primary)]"
              >
                Atur target
              </button>
            </div>
            <div className="text-2xl font-bold tabular-nums">{formatRupiah(fin.savingsBalance)}</div>
            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--border-subtle)] text-xs">
              <div>
                <div className="text-[var(--text-secondary)]">Target saldo</div>
                <div className="font-semibold tabular-nums mt-0.5">
                  {state.savingsTarget > 0 ? formatRupiah(state.savingsTarget) : "Belum diatur"}
                </div>
              </div>
              <div>
                <div className="text-[var(--text-secondary)]">Kekurangan</div>
                <div className="font-semibold tabular-nums mt-0.5">
                  {state.savingsTarget > 0 ? formatRupiah(fin.savingsShortfall) : "-"}
                </div>
              </div>
            </div>
            {fin.savingsMonthlyTarget !== null && (
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3 text-xs">
                {fin.monthsUntilSavingsTarget <= 0 ? (
                  <span>
                    Target tanggal terlewat. Kekurangan langsung:{" "}
                    <strong className="tabular-nums">{formatRupiah(fin.savingsShortfall)}</strong>
                  </span>
                ) : (
                  <span>
                    Perlu menabung{" "}
                    <strong className="tabular-nums">{formatRupiah(fin.savingsMonthlyTarget)}/bulan</strong>{" "}
                    ({fin.monthsUntilSavingsTarget} bulan hingga {formatTanggalID(state.savingsTargetDate)})
                  </span>
                )}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2.5">
            <h2 className="text-sm font-semibold">Mutasi tabungan</h2>
            <ul className="divide-y divide-[var(--border-subtle)]">
              {state.savingsEntries.map((entry) => (
                <li key={entry.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{entry.note}</p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {formatTanggalID(entry.date)} ·{" "}
                      {entry.type === "initial"
                        ? "Saldo awal"
                        : entry.type === "deposit"
                        ? "Setoran"
                        : "Penarikan"}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      entry.type === "withdrawal"
                        ? "text-[var(--status-danger)]"
                        : "text-[var(--status-success)]"
                    }`}
                  >
                    {entry.type === "withdrawal" ? "-" : "+"}
                    {formatRupiah(entry.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <button
            type="button"
            onClick={() => setShowSavModal(true)}
            className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Catat setoran / penarikan</span>
          </button>
        </div>
      )}

      {/* TAB 4: LAPORAN REALISASI (F30) */}
      {keuanganTab === "laporan" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            <select
              aria-label="Filter acara laporan"
              value={repEvent}
              onChange={(e) => setRepEvent(e.target.value)}
              className="h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium"
            >
              <option value="all">Semua acara</option>
              <option value="shared">Biaya bersama</option>
              {state.events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter kategori laporan"
              value={repCat}
              onChange={(e) => setRepCat(e.target.value)}
              className="h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium"
            >
              <option value="all">Semua kategori</option>
              {Array.from(
                new Set([
                  ...STANDARD_CATEGORIES,
                  ...state.budgetItems.map((b) => b.category),
                  "Lainnya",
                ])
              ).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <MetricBox
              label="Subtotal transaksi filter"
              value={formatRupiah(filteredReportPayments.reduce((s, p) => s + p.amount, 0))}
            />
            <MetricBox label="Sisa komitmen total" value={formatRupiah(fin.remainingObligation)} />
          </div>

          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Receipt className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Daftar transaksi ({filteredReportPayments.length})</span>
            </div>
            <ul className="divide-y divide-[var(--border-subtle)]">
              {filteredReportPayments.map((p) => (
                <li key={p.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-medium">{p.title}</p>
                    <p className="text-xs text-[var(--text-secondary)]">{formatTanggalID(p.paidAt)}</p>
                  </div>
                  <span className="font-bold tabular-nums">{formatRupiah(p.amount)}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => exportFinancePdf(state, repEvent, repCat)}
              className="w-full h-12 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--bg-surface)] text-[var(--accent-primary)] font-semibold text-sm flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Laporan (.PDF)</span>
            </button>
            <button
              type="button"
              onClick={() => exportFinanceReportXlsx(state, repEvent, repCat)}
              className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Ekspor Laporan (.XLSX)</span>
            </button>
          </div>
        </div>
      )}

      {/* Modal Catat Pembayaran */}
      {showPayModal && (
        <ModalDialog title="Catat Pembayaran" onClose={() => setShowPayModal(false)}>
          {state.budgetItems.length === 0 ? (
            <div className="space-y-4">
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Belum ada pos biaya pada anggaran. Buat minimal satu pos biaya terlebih dahulu (mis. Katering atau Venue) sebelum mencatat pembayaran.
              </p>
              <button
                type="button"
                onClick={() => {
                  setShowPayModal(false);
                  setShowItemModal(true);
                }}
                className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
              >
                + Buat Pos Biaya Pertama
              </button>
            </div>
          ) : (
            <form onSubmit={handlePaymentSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Pos biaya / kontrak
                </label>
                <select
                  value={payBudgetId || state.budgetItems[0]?.id || ""}
                  onChange={(e) => setPayBudgetId(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                >
                  {state.budgetItems.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Keterangan pembayaran
                </label>
                <input
                  type="text"
                  required
                  value={payTitle}
                  onChange={(e) => setPayTitle(e.target.value)}
                  placeholder="Mis. Termin 2 Katering"
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Nominal (Rp)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Tanggal bayar
                  </label>
                  <input
                    type="date"
                    required
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Sumber dana
                </label>
                <select
                  value={paySource}
                  onChange={(e) => setPaySource(e.target.value as "savings" | "other")}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                >
                  <option value="savings">Tabungan Nikah (otomatis potong saldo)</option>
                  <option value="other">Sumber dana lain (tidak memotong tabungan)</option>
                </select>
              </div>
              {payError && (
                <p role="alert" className="text-xs text-[var(--status-danger)] bg-[var(--status-danger-bg)] p-2.5 rounded-xl">
                  {payError}
                </p>
              )}
              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
              >
                Simpan pembayaran
              </button>
            </form>
          )}
        </ModalDialog>
      )}

      {/* Modal Tambah / Edit Pos Biaya */}
      {showItemModal && (
        <ModalDialog
          title={editingItem ? "Edit Pos Biaya" : "Tambah Pos Biaya"}
          onClose={() => {
            setShowItemModal(false);
            setEditingItem(null);
            setItemError(null);
          }}
        >
          <form onSubmit={handleSaveBudgetItem} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Nama pos biaya / vendor
              </label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="Mis. Dokumentasi foto & video, Katering, Sewa software"
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Kategori
                </label>
                <select
                  aria-label="Kategori pos biaya"
                  value={itemCategory}
                  onChange={(e) => setItemCategory(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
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
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Untuk acara
                </label>
                <select
                  value={itemEventId}
                  onChange={(e) => setItemEventId(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                >
                  <option value="shared">Biaya bersama</option>
                  {state.events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {itemCategory === "Lainnya" && (
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Kategori lainnya (isi manual)
                </label>
                <input
                  type="text"
                  placeholder="Mis. MUA, MC & Hiburan, Souvenir, Software Undangan"
                  value={itemCustomCategory}
                  onChange={(e) => setItemCustomCategory(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
            )}

            {state.vendors.filter((v) => !v.archived).length > 0 && (
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Tautkan vendor (opsional)
                </label>
                <select
                  value={itemVendorId}
                  onChange={(e) => setItemVendorId(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                >
                  <option value="">Tidak ditautkan</option>
                  {state.vendors
                    .filter((v) => !v.archived)
                    .map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.category})
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Estimasi Plan A (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={itemPlanA}
                  onChange={(e) => setItemPlanA(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Estimasi Plan B (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={itemPlanB}
                  onChange={(e) => setItemPlanB(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Nilai deal / final (Rp, opsional)
              </label>
              <input
                type="number"
                min="0"
                placeholder="Kosongkan jika masih tahap estimasi"
                value={itemAgreed}
                onChange={(e) => setItemAgreed(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
              />
              <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                Jika diisi, proyeksi &amp; sisa tagihan otomatis memakai nominal deal ini.
              </p>
            </div>

            {itemError && (
              <p role="alert" className="text-xs text-[var(--status-danger)] bg-[var(--status-danger-bg)] p-2.5 rounded-xl">
                {itemError}
              </p>
            )}

            <button
              type="submit"
              disabled={itemBusy}
              className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm disabled:opacity-60"
            >
              {itemBusy
                ? "Menyimpan..."
                : editingItem
                ? "Simpan perubahan"
                : "Simpan pos biaya"}
            </button>
          </form>
        </ModalDialog>
      )}

      {/* Konfirmasi Hapus Pos Biaya */}
      {deletingItem && (
        <ModalDialog
          title="Hapus Pos Biaya?"
          onClose={() => !itemBusy && setDeletingItem(null)}
        >
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Pos biaya <strong className="text-[var(--text-primary)]">{deletingItem.name}</strong> akan dihapus dari anggaran.
            </p>
            {getBudgetItemPaid(deletingItem.id, state.payments) > 0 && (
              <div className="p-3 rounded-xl bg-[var(--status-warning-bg)] text-[var(--status-warning)] text-xs leading-relaxed">
                Pos ini sudah memiliki riwayat pembayaran terbayar sebesar{" "}
                <strong>
                  {formatRupiah(getBudgetItemPaid(deletingItem.id, state.payments))}
                </strong>
                . Menghapusnya juga akan menghapus catatan pembayaran terkait.
              </div>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={itemBusy}
                onClick={() => setDeletingItem(null)}
                className="h-11 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={itemBusy}
                onClick={async () => {
                  setItemBusy(true);
                  const res = await deleteBudgetItem(deletingItem.id);
                  setItemBusy(false);
                  if (res.ok) setDeletingItem(null);
                }}
                className="h-11 rounded-xl bg-[var(--status-danger)] text-white text-xs font-semibold disabled:opacity-60"
              >
                {itemBusy ? "Menghapus..." : "Ya, hapus"}
              </button>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* Modal Ubah Target Anggaran */}
      {showCapModal && (
        <ModalDialog title="Ubah Target Anggaran" onClose={() => setShowCapModal(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setBudgetCap(Math.max(0, parseInt(capInput, 10) || 0));
              setShowCapModal(false);
            }}
            className="space-y-3"
          >
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Target batas anggaran total (Rp)
              </label>
              <input
                type="number"
                min="0"
                required
                value={capInput}
                onChange={(e) => setCapInput(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
            >
              Simpan anggaran
            </button>
          </form>
        </ModalDialog>
      )}

      {/* Modal Catat Setoran / Penarikan */}
      {showSavModal && (
        <ModalDialog title="Mutasi Tabungan" onClose={() => setShowSavModal(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const amt = parseInt(savAmount, 10);
              if (!amt || amt <= 0) return;
              addSavingsEntry({
                type: savType,
                amount: amt,
                date: state.simulatedToday,
                note: savNote.trim() || (savType === "deposit" ? "Setoran tabungan" : "Penarikan manual"),
              });
              setSavAmount("");
              setSavNote("");
              setShowSavModal(false);
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-2 gap-2">
              {(["deposit", "withdrawal"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSavType(t)}
                  className={`h-11 rounded-xl text-xs font-semibold border ${
                    savType === t
                      ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border-transparent"
                      : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                  }`}
                >
                  {t === "deposit" ? "Setoran (+)" : "Penarikan (-)"}
                </button>
              ))}
            </div>
            <input
              type="number"
              min="1"
              required
              placeholder="Nominal (Rp)"
              value={savAmount}
              onChange={(e) => setSavAmount(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
            />
            <input
              type="text"
              placeholder="Catatan"
              value={savNote}
              onChange={(e) => setSavNote(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
            >
              Simpan mutasi
            </button>
          </form>
        </ModalDialog>
      )}

      {/* Modal Target Tabungan */}
      {showSavGoalModal && (
        <ModalDialog title="Target Tabungan" onClose={() => setShowSavGoalModal(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateSavingsGoal(Math.max(0, parseInt(goalTarget, 10) || 0), goalDate);
              setShowSavGoalModal(false);
            }}
            className="space-y-3"
          >
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Target saldo (Rp) — isi 0 jika belum diatur
              </label>
              <input
                type="number"
                min="0"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Tanggal target
              </label>
              <input
                type="date"
                value={goalDate}
                onChange={(e) => setGoalDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-on-primary)] font-semibold text-sm"
            >
              Simpan target
            </button>
          </form>
        </ModalDialog>
      )}
    </div>
  );
}

function MetricBox({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
      <div className="text-[11px] text-[var(--text-secondary)]">{label}</div>
      <div
        className={`text-sm font-bold tabular-nums mt-1 ${
          danger ? "text-[var(--status-danger)]" : "text-[var(--text-primary)]"
        }`}
      >
        {value}
      </div>
    </div>
  );
}

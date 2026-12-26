"use client";

import JSZip from "jszip";
import * as XLSX from "xlsx";
import { calculateFinancialSummary } from "./calculations";
import { normalizeWhatsAppNumber, sanitizeSpreadsheetCell } from "./format";
import { GuestItem, WeddingEvent, WeddingState } from "./types";

export interface ParsedGuestRow {
  rowIndex: number;
  name: string;
  phone: string;
  group: string;
  eventName: string;
  matchedEventId: string | null;
  pax: number;
  note: string;
  errors: string[];
  isDuplicateWarning: boolean;
}

export function downloadGuestTemplateXlsx(events: WeddingEvent[]) {
  const defaultEvent = events[0]?.name ?? "Resepsi";
  const rows = [
    ["Nama", "Nomor WhatsApp", "Kelompok", "Acara", "Jumlah Orang", "Catatan"],
    ["Raka Pratama", "081234567890", "Rekan Kerja", defaultEvent, 2, "Meja depan"],
    ["Ibu Ratna", "", "Keluarga Besar", defaultEvent, 4, "Undangan fisik"],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  // Paksa kolom Nomor WhatsApp sebagai teks
  ws["B2"].t = "s";
  ws["B3"].t = "s";
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Template Tamu");
  XLSX.writeFile(wb, "nikah-kit-template-tamu.xlsx");
}

export function exportGuestsXlsx(guests: GuestItem[], events: WeddingEvent[]) {
  const rows: (string | number)[][] = [
    ["Nama", "Nomor WhatsApp", "Kelompok", "Acara", "Jumlah Orang", "Catatan"],
  ];
  for (const g of guests) {
    for (const evLink of g.events) {
      const evName = events.find((e) => e.id === evLink.eventId)?.name ?? evLink.eventId;
      rows.push([
        sanitizeSpreadsheetCell(g.name),
        sanitizeSpreadsheetCell(g.phone),
        sanitizeSpreadsheetCell(g.group),
        sanitizeSpreadsheetCell(evName),
        evLink.pax,
        sanitizeSpreadsheetCell(g.note),
      ]);
    }
  }
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Daftar Tamu");
  XLSX.writeFile(wb, "nikah-kit-daftar-tamu.xlsx");
}

export async function parseGuestImportFile(
  file: File,
  events: WeddingEvent[],
  existingGuests: GuestItem[]
): Promise<ParsedGuestRow[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array", raw: false });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return [];
  const ws = wb.Sheets[sheetName];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: "" });

  const seenInImport = new Set<string>();
  const existingKeys = new Set<string>();
  for (const g of existingGuests) {
    for (const ev of g.events) {
      existingKeys.add(`${ev.eventId}::${g.name.trim().toLowerCase()}`);
      if (g.phone.trim()) {
        const norm = normalizeWhatsAppNumber(g.phone);
        if (norm.valid) existingKeys.add(`${ev.eventId}::${norm.waDigits}`);
      }
    }
  }

  return json.map((raw, idx) => {
    const name = String(raw["Nama"] ?? raw["nama"] ?? "").trim();
    const phone = String(raw["Nomor WhatsApp"] ?? raw["Nomor"] ?? raw["WhatsApp"] ?? "").trim();
    const group = String(raw["Kelompok"] ?? "Umum").trim() || "Umum";
    const eventName = String(raw["Acara"] ?? "").trim();
    const paxRaw = raw["Jumlah Orang"] ?? raw["Pax"] ?? "";
    const pax = Number(paxRaw);
    const note = String(raw["Catatan"] ?? "").trim();

    const errors: string[] = [];
    if (!name) errors.push("Nama wajib diisi");

    const matchedEv = events.find(
      (e) => e.name.trim().toLowerCase() === eventName.toLowerCase()
    );
    if (!matchedEv) {
      errors.push(eventName ? `Acara "${eventName}" tidak dikenali` : "Acara wajib diisi");
    }

    if (!Number.isInteger(pax) || pax <= 0) {
      errors.push("Jumlah Orang harus bilangan bulat positif");
    }

    let isDuplicateWarning = false;
    if (matchedEv && name) {
      const nameKey = `${matchedEv.id}::${name.toLowerCase()}`;
      const norm = normalizeWhatsAppNumber(phone);
      const phoneKey = norm.valid ? `${matchedEv.id}::${norm.waDigits}` : null;
      if (
        existingKeys.has(nameKey) ||
        seenInImport.has(nameKey) ||
        (phoneKey && (existingKeys.has(phoneKey) || seenInImport.has(phoneKey)))
      ) {
        isDuplicateWarning = true;
      }
      seenInImport.add(nameKey);
      if (phoneKey) seenInImport.add(phoneKey);
    }

    return {
      rowIndex: idx + 2,
      name,
      phone,
      group,
      eventName,
      matchedEventId: matchedEv?.id ?? null,
      pax: Number.isFinite(pax) ? pax : 0,
      note,
      errors,
      isDuplicateWarning,
    };
  });
}

export function exportFinanceReportXlsx(state: WeddingState, eventFilter: string, categoryFilter: string) {
  const summary = calculateFinancialSummary(state);
  const filteredPayments = state.payments.filter((p) => {
    const budget = state.budgetItems.find((b) => b.id === p.budgetItemId);
    if (eventFilter !== "all" && budget && budget.eventId !== eventFilter) return false;
    if (categoryFilter !== "all" && budget && budget.category !== categoryFilter) return false;
    return true;
  });

  const wb = XLSX.utils.book_new();
  const summaryRows = [
    ["Ringkasan Keuangan NikahKit", state.coupleName],
    ["Target Anggaran", summary.pagu],
    ["Rencana Aktif", `Plan ${state.activePlan}`],
    ["Total Estimasi Plan A", summary.totalPlanA],
    ["Total Estimasi Plan B", summary.totalPlanB],
    ["Proyeksi Akhir", summary.projectedTotal],
    ["Total Terbayar", summary.totalPaid],
    ["Sisa Tagihan", summary.remainingBill],
    ["Sisa Kewajiban Deal", summary.remainingObligation],
    ["Sisa Anggaran", summary.remainingBudgetCap],
    ["Saldo Tabungan", summary.savingsBalance],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), "Ringkasan");

  const payRows: (string | number)[][] = [
    ["Tanggal", "Judul Pembayaran", "Pos Biaya", "Vendor", "Sumber Dana", "Nominal"],
  ];
  for (const p of filteredPayments) {
    const b = state.budgetItems.find((item) => item.id === p.budgetItemId);
    const v = state.vendors.find((ven) => ven.id === p.vendorId);
    payRows.push([
      p.paidAt,
      sanitizeSpreadsheetCell(p.title),
      sanitizeSpreadsheetCell(b?.name ?? "-"),
      sanitizeSpreadsheetCell(v?.name ?? "-"),
      p.source === "savings" ? "Tabungan" : "Dana Lain",
      p.amount,
    ]);
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(payRows), "Transaksi");
  XLSX.writeFile(wb, "nikah-kit-laporan-keuangan.xlsx");
}

/**
 * Unduh semua data menjadi arsip ZIP (XLSX multi-sheet + folder gambar moodboard).
 * Tidak pernah menyertakan password, token, atau kode lisensi.
 */
export async function downloadFullArchiveZip(
  state: WeddingState
): Promise<{ ok: boolean; failedImages: string[] }> {
  const zip = new JSZip();
  const wb = XLSX.utils.book_new();
  const summary = calculateFinancialSummary(state);

  const addSheet = (name: string, rows: (string | number | boolean | null)[][]) => {
    const safeRows = rows.map((row) =>
      row.map((cell) => (typeof cell === "string" ? sanitizeSpreadsheetCell(cell) : cell ?? ""))
    );
    const ws = XLSX.utils.aoa_to_sheet(safeRows);
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
  };

  addSheet("Profil & Acara", [
    ["Pasangan", state.coupleName, "Target Anggaran", state.budgetCap, "Plan Aktif", state.activePlan, "Tema", state.theme],
    [],
    ["ID Acara", "Nama Acara", "Tanggal Lokal", "Waktu", "Zona Waktu", "Lokasi", "Acara Utama"],
    ...state.events.map((e) => [
      e.id,
      e.name,
      e.date,
      e.time,
      e.timezone,
      e.location,
      e.id === state.primaryEventId ? "Ya" : "Tidak",
    ]),
  ]);

  addSheet("Tugas", [
    ["ID", "Judul", "Kategori", "Pihak", "Acara", "Tenggat", "Selesai", "Perlu Ditinjau", "Catatan"],
    ...state.tasks.map((t) => [
      t.id,
      t.title,
      t.category,
      t.party === "Pria" ? "Pengantin Pria" : t.party === "Wanita" ? "Pengantin Perempuan" : "Bersama",
      state.events.find((e) => e.id === t.eventId)?.name ?? t.eventId,
      t.dueDate,
      t.completed ? "Ya" : "Belum",
      t.needsReview ? "Ya" : "Tidak",
      t.note,
    ]),
  ]);

  addSheet("Dokumen", [
    ["ID", "Judul", "Acara", "Pihak", "Status", "Tenggat", "Catatan"],
    ...state.documents.map((d) => [
      d.id,
      d.title,
      state.events.find((e) => e.id === d.eventId)?.name ?? d.eventId,
      d.party,
      d.status,
      d.dueDate,
      d.note,
    ]),
  ]);

  addSheet("Anggaran AB", [
    ["ID", "Pos Biaya", "Kategori", "Acara", "Plan A", "Plan B", "Nilai Deal"],
    ...state.budgetItems.map((b) => [
      b.id,
      b.name,
      b.category,
      b.eventId === "shared" ? "Bersama" : state.events.find((e) => e.id === b.eventId)?.name ?? b.eventId,
      b.planA ?? "",
      b.planB ?? "",
      b.agreedAmount ?? "",
    ]),
  ]);

  addSheet("Vendor", [
    ["ID", "Nama", "Kategori", "Kontak", "Tautan", "Status", "Penawaran", "Nilai Deal", "Kelebihan", "Kekurangan", "Diarsipkan", "Catatan"],
    ...state.vendors.map((v) => [
      v.id,
      v.name,
      v.category,
      v.phone,
      v.link,
      v.status,
      v.quotedAmount ?? "",
      v.dealAmount ?? "",
      v.pros,
      v.cons,
      v.archived ? "Ya" : "Tidak",
      v.note,
    ]),
  ]);

  addSheet("Susunan Panitia", [
    ["Nama", "Peran", "Acara", "Kontak", "Catatan"],
    ...state.committee.map((c) => [
      c.name,
      c.role,
      c.eventId === "shared" ? "Semua acara" : state.events.find((e) => e.id === c.eventId)?.name ?? c.eventId,
      c.phone,
      c.note,
    ]),
  ]);

  addSheet("Tagihan & Bayar", [
    ["Jenis", "Judul", "Tanggal", "Nominal", "Sumber"],
    ...state.installments.map((i) => ["Jadwal Tagihan", i.title, i.dueDate, i.amount, `Terbayar ${i.paidAmount}`]),
    ...state.payments.map((p) => ["Transaksi Sah", p.title, p.paidAt, p.amount, p.source]),
  ]);

  addSheet("Tabungan & Laporan", [
    ["Ringkasan", "Nilai"],
    ["Proyeksi Akhir", summary.projectedTotal],
    ["Total Terbayar", summary.totalPaid],
    ["Sisa Kewajiban", summary.remainingObligation],
    ["Saldo Tabungan", summary.savingsBalance],
    [],
    ["Jenis Mutasi", "Tanggal", "Nominal", "Catatan"],
    ...state.savingsEntries.map((s) => [s.type, s.date, s.amount, s.note]),
  ]);

  addSheet("Tamu & Acara", [
    ["ID Tamu", "Nama", "Nomor WhatsApp", "Kelompok", "Acara", "Jumlah Orang", "Catatan"],
    ...state.guests.flatMap((g) =>
      g.events.map((ev) => [
        g.id,
        g.name,
        g.phone,
        g.group,
        state.events.find((e) => e.id === ev.eventId)?.name ?? ev.eventId,
        ev.pax,
        g.note,
      ])
    ),
  ]);

  addSheet("Seserahan", [
    ["Barang", "Pihak", "Jumlah", "Harga Satuan", "Aktual", "Status Dibeli", "Tautan"],
    ...state.gifts.map((gf) => [
      gf.name,
      gf.party,
      gf.quantity,
      gf.unitPrice,
      gf.actualAmount ?? "",
      gf.purchased ? "Sudah" : "Belum",
      gf.link,
    ]),
  ]);

  addSheet("Rundown", [
    ["Acara", "Mulai", "Selesai", "Kegiatan", "Lokasi", "PIC", "Catatan"],
    ...state.rundown.map((r) => [
      state.events.find((e) => e.id === r.eventId)?.name ?? r.eventId,
      r.startTime,
      r.endTime,
      r.title,
      r.location,
      r.pic,
      r.note,
    ]),
  ]);

  addSheet("Catatan", [
    ["Judul", "Acara", "Terakhir Diubah", "Versi", "Isi"],
    ...state.notes.map((n) => [
      n.title,
      n.eventId ? state.events.find((e) => e.id === n.eventId)?.name ?? n.eventId : "Umum",
      n.updatedAt,
      n.version,
      n.content,
    ]),
  ]);

  addSheet("Indeks Moodboard", [
    ["ID", "Judul", "Kategori", "Jenis", "Nama Berkas / Tautan", "Keterangan"],
    ...state.inspirations.map((ins, idx) => [
      ins.id,
      ins.title,
      ins.category,
      ins.kind,
      ins.kind === "image" ? `moodboard/${ins.id}-${idx + 1}.jpg` : ins.externalUrl ?? "",
      ins.note,
    ]),
  ]);

  const xlsxBytes = XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
  zip.file("nikah-kit-arsip-lengkap.xlsx", xlsxBytes);

  const imgFolder = zip.folder("moodboard");
  const failedImages: string[] = [];

  for (let idx = 0; idx < state.inspirations.length; idx++) {
    const ins = state.inspirations[idx];
    if (ins.kind !== "image" || !ins.imageUrl || !imgFolder) continue;
    try {
      const resp = await fetch(ins.imageUrl);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const blob = await resp.blob();
      imgFolder.file(`${ins.id}-${idx + 1}.jpg`, blob);
    } catch {
      failedImages.push(ins.title);
    }
  }

  const zipBlob = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `nikah-kit-arsip-${state.coupleName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);

  return { ok: failedImages.length === 0, failedImages };
}

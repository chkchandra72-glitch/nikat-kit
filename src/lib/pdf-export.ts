"use client";

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { calculateFinancialSummary, getBudgetItemPaid } from "./calculations";
import { formatRupiah, formatTanggalID, timeToMinutes } from "./format";
import { PartySide, WeddingState } from "./types";

let cachedLogoDataUrl: string | null | undefined;

function slugifyCouple(name: string): string {
  const s = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s || "pasangan";
}

function partyLabel(party: PartySide | "all"): string {
  if (party === "Pria") return "Pengantin Pria";
  if (party === "Wanita") return "Pengantin Perempuan";
  if (party === "Bersama") return "Bersama";
  return "Semua Pihak";
}

async function fetchImageAsDataUrl(url: string, maxPx = 420): Promise<string | null> {
  try {
    const resp = await fetch(url);
    if (!resp.ok) return null;
    const blob = await resp.blob();
    const objUrl = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = objUrl;
      });
      const scale = Math.min(1, maxPx / Math.max(img.width || 1, img.height || 1));
      const w = Math.max(1, Math.round((img.width || maxPx) * scale));
      const h = Math.max(1, Math.round((img.height || maxPx) * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL("image/jpeg", 0.85);
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  } catch {
    return null;
  }
}

async function getBrandMarkDataUrl(): Promise<string | null> {
  if (cachedLogoDataUrl !== undefined) return cachedLogoDataUrl;
  cachedLogoDataUrl = await fetchImageAsDataUrl("/images/nikahkit-mark.png", 180);
  return cachedLogoDataUrl;
}

function getLastTableY(doc: jsPDF, fallback = 46): number {
  const withTable = doc as unknown as { lastAutoTable?: { finalY?: number } };
  return withTable.lastAutoTable?.finalY ?? fallback;
}

async function createBrandPdf(opts: {
  title: string;
  subtitle: string;
  coupleName: string;
}): Promise<{ doc: jsPDF; startY: number }> {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();

  // Header latar sage lembut
  doc.setFillColor(245, 247, 245);
  doc.rect(0, 0, pageW, 34, "F");
  doc.setFillColor(53, 94, 82);
  doc.rect(0, 0, pageW, 2.2, "F");

  const mark = await getBrandMarkDataUrl();
  let textStartX = 14;
  if (mark) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(14, 7.5, 19, 19, 3, 3, "F");
    doc.addImage(mark, "JPEG", 15.2, 8.7, 16.6, 16.6);
    textStartX = 37;
  }

  doc.setTextColor(53, 94, 82);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("NIKAHKIT · WEDDING PLANNER", textStartX, 11.5);

  doc.setTextColor(32, 52, 47);
  doc.setFontSize(15);
  doc.text(opts.title, textStartX, 18.5);

  doc.setTextColor(91, 109, 104);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  const subLines = doc.splitTextToSize(
    `${opts.coupleName}  ·  ${opts.subtitle}`,
    pageW - textStartX - 14
  );
  doc.text(subLines, textStartX, 24.5);

  doc.setDrawColor(230, 225, 216);
  doc.line(14, 34, pageW - 14, 34);

  return { doc, startY: 40 };
}

function savePdfWithFooter(doc: jsPDF, filename: string) {
  const pageCount = doc.getNumberOfPages();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const printedAt = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(230, 225, 216);
    doc.line(14, pageH - 13, pageW - 14, pageH - 13);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(120, 136, 131);
    doc.text(`Dibagikan melalui NikahKit · Diunduh ${printedAt}`, 14, pageH - 8);
    doc.text(`Halaman ${i} dari ${pageCount}`, pageW - 14, pageH - 8, { align: "right" });
  }

  doc.save(filename);
}

const TABLE_HEAD_STYLE = {
  fillColor: [53, 94, 82] as [number, number, number],
  textColor: [255, 255, 255] as [number, number, number],
  fontStyle: "bold" as const,
  fontSize: 9,
};

const TABLE_BODY_STYLE = {
  textColor: [32, 52, 47] as [number, number, number],
  fontSize: 8.5,
  cellPadding: 2.6,
};

const TABLE_ALT_STYLE = {
  fillColor: [248, 249, 247] as [number, number, number],
};

/** 1. Unduh PDF Rundown Acara (untuk WO / MC / Fotografer / Vendor) */
export async function exportRundownPdf(state: WeddingState, eventId: string) {
  const ev = state.events.find((e) => e.id === eventId) ?? state.events[0];
  const items = state.rundown
    .filter((r) => !ev || r.eventId === ev.id)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const subtitleParts = [
    ev?.name ?? "Rundown Acara",
    ev?.date ? formatTanggalID(ev.date) : "Tanggal belum diatur",
    ev?.location || "",
  ].filter(Boolean);

  const { doc, startY } = await createBrandPdf({
    title: `Rundown Acara · ${ev?.name ?? "Pernikahan"}`,
    subtitle: subtitleParts.join(" · "),
    coupleName: state.coupleName,
  });

  autoTable(doc, {
    startY,
    head: [["Waktu", "Kegiatan", "Lokasi", "PIC", "Catatan"]],
    body:
      items.length > 0
        ? items.map((r) => [
            `${r.startTime} - ${r.endTime}`,
            r.title,
            r.location || "-",
            r.pic || "-",
            r.note || "-",
          ])
        : [["-", "Belum ada kegiatan rundown tercatat", "-", "-", "-"]],
    headStyles: TABLE_HEAD_STYLE,
    bodyStyles: TABLE_BODY_STYLE,
    alternateRowStyles: TABLE_ALT_STYLE,
    columnStyles: {
      0: { cellWidth: 27 },
      1: { cellWidth: 46 },
      2: { cellWidth: 36 },
      3: { cellWidth: 30 },
    },
  });

  savePdfWithFooter(
    doc,
    `nikahkit-rundown-${slugifyCouple(ev?.name ?? state.coupleName)}.pdf`
  );
}

/** 2. Unduh PDF Checklist Persiapan */
export async function exportChecklistPdf(
  state: WeddingState,
  eventFilter: string,
  partyFilter: "all" | PartySide
) {
  const tasks = state.tasks.filter((t) => {
    const matchEv = eventFilter === "all" || t.eventId === eventFilter;
    const matchParty = partyFilter === "all" || t.party === partyFilter;
    return matchEv && matchParty;
  });
  const evName =
    eventFilter === "all"
      ? "Semua Acara"
      : state.events.find((e) => e.id === eventFilter)?.name ?? "Acara";

  const { doc, startY } = await createBrandPdf({
    title: "Checklist Persiapan Pernikahan",
    subtitle: `${evName} · ${partyLabel(partyFilter)} · ${tasks.filter((t) => t.completed).length}/${tasks.length} selesai`,
    coupleName: state.coupleName,
  });

  autoTable(doc, {
    startY,
    head: [["Status", "Tugas", "Pihak", "Acara", "Tenggat", "Catatan"]],
    body:
      tasks.length > 0
        ? tasks.map((t) => [
            t.completed ? "Selesai" : t.needsReview ? "Tinjau" : "Belum",
            t.title,
            partyLabel(t.party),
            state.events.find((e) => e.id === t.eventId)?.name ?? "-",
            t.dueDate ? formatTanggalID(t.dueDate) : "-",
            t.note || "-",
          ])
        : [["-", "Tidak ada tugas pada filter ini", "-", "-", "-", "-"]],
    headStyles: TABLE_HEAD_STYLE,
    bodyStyles: TABLE_BODY_STYLE,
    alternateRowStyles: TABLE_ALT_STYLE,
    columnStyles: { 0: { cellWidth: 18 }, 2: { cellWidth: 28 }, 4: { cellWidth: 25 } },
  });

  savePdfWithFooter(doc, `nikahkit-checklist-${slugifyCouple(state.coupleName)}.pdf`);
}

/** 3. Unduh PDF Dokumen Administrasi */
export async function exportDocumentsPdf(
  state: WeddingState,
  eventFilter: string,
  partyFilter: "all" | PartySide
) {
  const docs = state.documents.filter((d) => {
    const matchEv = eventFilter === "all" || d.eventId === eventFilter;
    const matchParty = partyFilter === "all" || d.party === partyFilter;
    return matchEv && matchParty;
  });
  const evName =
    eventFilter === "all"
      ? "Semua Acara"
      : state.events.find((e) => e.id === eventFilter)?.name ?? "Acara";

  const { doc, startY } = await createBrandPdf({
    title: "Daftar Dokumen Administrasi",
    subtitle: `${evName} · ${partyLabel(partyFilter)}`,
    coupleName: state.coupleName,
  });

  autoTable(doc, {
    startY,
    head: [["Dokumen", "Pihak", "Acara", "Status", "Target", "Catatan"]],
    body:
      docs.length > 0
        ? docs.map((d) => [
            d.title,
            partyLabel(d.party),
            state.events.find((e) => e.id === d.eventId)?.name ?? "-",
            d.status,
            d.dueDate ? formatTanggalID(d.dueDate) : "-",
            d.note || "-",
          ])
        : [["Belum ada dokumen pada filter ini", "-", "-", "-", "-", "-"]],
    headStyles: TABLE_HEAD_STYLE,
    bodyStyles: TABLE_BODY_STYLE,
    alternateRowStyles: TABLE_ALT_STYLE,
  });

  savePdfWithFooter(doc, `nikahkit-dokumen-${slugifyCouple(state.coupleName)}.pdf`);
}

/** 4. Unduh PDF Keuangan & Anggaran */
export async function exportFinancePdf(
  state: WeddingState,
  eventFilter = "all",
  categoryFilter = "all"
) {
  const summary = calculateFinancialSummary(state);
  const filteredPayments = state.payments.filter((p) => {
    const budget = state.budgetItems.find((b) => b.id === p.budgetItemId);
    if (eventFilter !== "all" && budget && budget.eventId !== eventFilter) return false;
    if (categoryFilter !== "all" && budget && budget.category !== categoryFilter) return false;
    return true;
  });

  const { doc, startY } = await createBrandPdf({
    title: "Ringkasan Anggaran & Realisasi Keuangan",
    subtitle: `Rencana Aktif: Plan ${state.activePlan} · Target ${formatRupiah(summary.pagu)}`,
    coupleName: state.coupleName,
  });

  autoTable(doc, {
    startY,
    head: [["Ringkasan", "Nominal", "Keterangan", "Nominal"]],
    body: [
      ["Target Anggaran", formatRupiah(summary.pagu), "Total Terbayar", formatRupiah(summary.totalPaid)],
      ["Proyeksi Biaya", formatRupiah(summary.projectedTotal), "Sisa Tagihan", formatRupiah(summary.remainingBill)],
      ["Estimasi Plan A", formatRupiah(summary.totalPlanA), "Sisa Anggaran", formatRupiah(summary.remainingBudgetCap)],
      ["Estimasi Plan B", formatRupiah(summary.totalPlanB), "Saldo Tabungan", formatRupiah(summary.savingsBalance)],
    ],
    headStyles: TABLE_HEAD_STYLE,
    bodyStyles: TABLE_BODY_STYLE,
    alternateRowStyles: TABLE_ALT_STYLE,
  });

  autoTable(doc, {
    startY: getLastTableY(doc, startY) + 7,
    head: [["Pos Biaya", "Kategori", `Estimasi (Plan ${state.activePlan})`, "Nilai Deal", "Terbayar"]],
    body:
      state.budgetItems.length > 0
        ? state.budgetItems.map((b) => {
            const est = state.activePlan === "A" ? b.planA : b.planB;
            const paid = getBudgetItemPaid(b.id, state.payments);
            return [
              b.name,
              b.category,
              est !== null ? formatRupiah(est) : "-",
              b.agreedAmount !== null ? formatRupiah(b.agreedAmount) : "-",
              formatRupiah(paid),
            ];
          })
        : [["Belum ada pos biaya", "-", "-", "-", "-"]],
    headStyles: TABLE_HEAD_STYLE,
    bodyStyles: TABLE_BODY_STYLE,
    alternateRowStyles: TABLE_ALT_STYLE,
  });

  autoTable(doc, {
    startY: getLastTableY(doc, startY) + 7,
    head: [["Tanggal", "Pembayaran", "Pos Biaya", "Sumber Dana", "Nominal"]],
    body:
      filteredPayments.length > 0
        ? filteredPayments.map((p) => {
            const b = state.budgetItems.find((item) => item.id === p.budgetItemId);
            return [
              formatTanggalID(p.paidAt),
              p.title,
              b?.name ?? "-",
              p.source === "savings" ? "Tabungan" : "Dana Lain",
              formatRupiah(p.amount),
            ];
          })
        : [["-", "Belum ada transaksi pembayaran", "-", "-", "-"]],
    headStyles: TABLE_HEAD_STYLE,
    bodyStyles: TABLE_BODY_STYLE,
    alternateRowStyles: TABLE_ALT_STYLE,
  });

  savePdfWithFooter(doc, `nikahkit-keuangan-${slugifyCouple(state.coupleName)}.pdf`);
}

/** 5. Unduh PDF Daftar Tamu (untuk Venue / Katering / Penerima Tamu) */
export async function exportGuestsPdf(state: WeddingState, eventFilter: string) {
  const guests = state.guests.filter(
    (g) => eventFilter === "all" || g.events.some((ev) => ev.eventId === eventFilter)
  );
  const totalPax = guests.reduce((sum, g) => {
    if (eventFilter === "all") {
      return sum + Math.max(0, ...g.events.map((e) => e.pax));
    }
    return sum + (g.events.find((e) => e.eventId === eventFilter)?.pax ?? 0);
  }, 0);

  const evName =
    eventFilter === "all"
      ? "Semua Acara"
      : state.events.find((e) => e.id === eventFilter)?.name ?? "Acara";

  const { doc, startY } = await createBrandPdf({
    title: `Daftar Tamu · ${evName}`,
    subtitle: `${guests.length} undangan · ${totalPax} estimasi tamu (pax)`,
    coupleName: state.coupleName,
  });

  autoTable(doc, {
    startY,
    head: [["No", "Nama Tamu", "Kelompok", "Kontak / WA", "Acara & Pax", "Catatan"]],
    body:
      guests.length > 0
        ? guests.map((g, idx) => {
            const evLabel = g.events
              .filter((ev) => eventFilter === "all" || ev.eventId === eventFilter)
              .map((ev) => {
                const name = state.events.find((e) => e.id === ev.eventId)?.name ?? "Acara";
                return `${name} (${ev.pax} org)`;
              })
              .join(", ");
            return [String(idx + 1), g.name, g.group, g.phone || "-", evLabel, g.note || "-"];
          })
        : [["-", "Belum ada tamu tercatat", "-", "-", "-", "-"]],
    headStyles: TABLE_HEAD_STYLE,
    bodyStyles: TABLE_BODY_STYLE,
    alternateRowStyles: TABLE_ALT_STYLE,
    columnStyles: { 0: { cellWidth: 10 }, 2: { cellWidth: 28 }, 3: { cellWidth: 30 } },
  });

  savePdfWithFooter(
    doc,
    `nikahkit-tamu-${slugifyCouple(evName === "Semua Acara" ? state.coupleName : evName)}.pdf`
  );
}

/** 6. Unduh PDF Susunan Panitia */
export async function exportCommitteePdf(state: WeddingState, eventFilter = "all") {
  const members = state.committee.filter(
    (c) => eventFilter === "all" || c.eventId === eventFilter || c.eventId === "shared"
  );
  const evName =
    eventFilter === "all"
      ? "Semua Acara"
      : state.events.find((e) => e.id === eventFilter)?.name ?? "Acara";

  const { doc, startY } = await createBrandPdf({
    title: "Susunan Panitia & Koordinator",
    subtitle: `${evName} · ${members.length} personil tercatat`,
    coupleName: state.coupleName,
  });

  autoTable(doc, {
    startY,
    head: [["No", "Nama", "Peran / Tugas", "Acara", "Kontak", "Catatan"]],
    body:
      members.length > 0
        ? members.map((m, idx) => [
            String(idx + 1),
            m.name,
            m.role,
            m.eventId === "shared"
              ? "Semua acara"
              : state.events.find((e) => e.id === m.eventId)?.name ?? "-",
            m.phone || "-",
            m.note || "-",
          ])
        : [["-", "Belum ada susunan panitia tercatat", "-", "-", "-", "-"]],
    headStyles: TABLE_HEAD_STYLE,
    bodyStyles: TABLE_BODY_STYLE,
    alternateRowStyles: TABLE_ALT_STYLE,
    columnStyles: { 0: { cellWidth: 10 } },
  });

  savePdfWithFooter(doc, `nikahkit-panitia-${slugifyCouple(state.coupleName)}.pdf`);
}

/** 7. Unduh PDF Vendor & Perbandingan */
export async function exportVendorsPdf(state: WeddingState, categoryFilter = "Semua") {
  const vendors = state.vendors.filter(
    (v) => !v.archived && (categoryFilter === "Semua" || v.category === categoryFilter)
  );

  const { doc, startY } = await createBrandPdf({
    title: "Daftar & Perbandingan Vendor",
    subtitle: `Kategori: ${categoryFilter} · ${vendors.length} vendor aktif`,
    coupleName: state.coupleName,
  });

  autoTable(doc, {
    startY,
    head: [["Vendor", "Kategori", "Status", "Penawaran", "Nilai Deal", "Kelebihan / Kekurangan", "Kontak"]],
    body:
      vendors.length > 0
        ? vendors.map((v) => {
            const notes: string[] = [];
            if (v.pros) notes.push(`(+) ${v.pros}`);
            if (v.cons) notes.push(`(-) ${v.cons}`);
            if (v.note) notes.push(v.note);
            return [
              v.name,
              v.category,
              v.status,
              v.quotedAmount !== null ? formatRupiah(v.quotedAmount) : "-",
              v.dealAmount !== null ? formatRupiah(v.dealAmount) : "-",
              notes.join(" · ") || "-",
              v.phone || v.link || "-",
            ];
          })
        : [["Belum ada vendor pada kategori ini", "-", "-", "-", "-", "-", "-"]],
    headStyles: TABLE_HEAD_STYLE,
    bodyStyles: TABLE_BODY_STYLE,
    alternateRowStyles: TABLE_ALT_STYLE,
  });

  savePdfWithFooter(doc, `nikahkit-vendor-${slugifyCouple(state.coupleName)}.pdf`);
}

/** 8. Unduh PDF Daftar Seserahan */
export async function exportGiftsPdf(
  state: WeddingState,
  partyFilter: "Semua" | "Pria" | "Wanita" = "Semua"
) {
  const gifts = state.gifts.filter((g) => partyFilter === "Semua" || g.party === partyFilter);

  const { doc, startY } = await createBrandPdf({
    title: "Daftar Seserahan Pernikahan",
    subtitle: `${partyFilter === "Semua" ? "Kedua Pihak" : `Dari Pihak ${partyFilter}`} · ${gifts.length} barang`,
    coupleName: state.coupleName,
  });

  autoTable(doc, {
    startY,
    head: [["Barang", "Pihak", "Jumlah", "Harga Satuan", "Total Estimasi", "Status", "Aktual"]],
    body:
      gifts.length > 0
        ? gifts.map((g) => [
            g.name,
            g.party,
            String(g.quantity),
            formatRupiah(g.unitPrice),
            formatRupiah(g.quantity * g.unitPrice),
            g.purchased ? "Sudah dibeli" : "Belum",
            g.actualAmount !== null ? formatRupiah(g.actualAmount) : "-",
          ])
        : [["Belum ada daftar seserahan", "-", "-", "-", "-", "-", "-"]],
    headStyles: TABLE_HEAD_STYLE,
    bodyStyles: TABLE_BODY_STYLE,
    alternateRowStyles: TABLE_ALT_STYLE,
  });

  savePdfWithFooter(doc, `nikahkit-seserahan-${slugifyCouple(state.coupleName)}.pdf`);
}

/** 9. Unduh PDF Catatan Diskusi */
export async function exportNotesPdf(state: WeddingState, searchQuery = "") {
  const q = searchQuery.trim().toLowerCase();
  const notes = state.notes.filter(
    (n) => !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
  );

  const { doc, startY } = await createBrandPdf({
    title: "Catatan Diskusi & Brief",
    subtitle: `${notes.length} catatan tersimpan`,
    coupleName: state.coupleName,
  });

  autoTable(doc, {
    startY,
    head: [["Judul & Acara", "Diubah", "Isi Catatan"]],
    body:
      notes.length > 0
        ? notes.map((n) => {
            const evName = n.eventId
              ? state.events.find((e) => e.id === n.eventId)?.name ?? "Umum"
              : "Umum";
            return [
              `${n.title}\n(${evName})`,
              n.updatedAt.slice(0, 10),
              n.content || "-",
            ];
          })
        : [["-", "-", "Belum ada catatan diskusi"]],
    headStyles: TABLE_HEAD_STYLE,
    bodyStyles: TABLE_BODY_STYLE,
    alternateRowStyles: TABLE_ALT_STYLE,
    columnStyles: { 0: { cellWidth: 46 }, 1: { cellWidth: 24 } },
  });

  savePdfWithFooter(doc, `nikahkit-catatan-${slugifyCouple(state.coupleName)}.pdf`);
}

/** 10. Unduh PDF Katalog Moodboard (termasuk pratinjau gambar jika tersedia) */
export async function exportMoodboardPdf(state: WeddingState, categoryFilter = "Semua") {
  const items = state.inspirations.filter(
    (i) => categoryFilter === "Semua" || i.category === categoryFilter
  );

  const { doc, startY } = await createBrandPdf({
    title: "Referensi Moodboard Pernikahan",
    subtitle: `Kategori: ${categoryFilter} · ${items.length} referensi`,
    coupleName: state.coupleName,
  });

  const resolvedImages = await Promise.all(
    items.map(async (item) =>
      item.kind === "image" && item.imageUrl
        ? await fetchImageAsDataUrl(item.imageUrl, 360)
        : null
    )
  );

  autoTable(doc, {
    startY,
    head: [["Pratinjau", "Judul", "Kategori", "Keterangan / Tautan"]],
    body:
      items.length > 0
        ? items.map((item, idx) => [
            resolvedImages[idx] ? "" : item.kind === "image" ? "[Gambar]" : "[Tautan]",
            item.title,
            item.category,
            [item.note, item.externalUrl].filter(Boolean).join("\n") || "-",
          ])
        : [["-", "Belum ada referensi moodboard", "-", "-"]],
    headStyles: TABLE_HEAD_STYLE,
    bodyStyles: { ...TABLE_BODY_STYLE, minCellHeight: 24, valign: "middle" },
    alternateRowStyles: TABLE_ALT_STYLE,
    columnStyles: { 0: { cellWidth: 32 }, 1: { cellWidth: 42 }, 2: { cellWidth: 26 } },
    didDrawCell: (data) => {
      if (data.section === "body" && data.column.index === 0) {
        const imgData = resolvedImages[data.row.index];
        if (imgData) {
          doc.addImage(imgData, "JPEG", data.cell.x + 2, data.cell.y + 2, 24, 20);
        }
      }
    },
  });

  savePdfWithFooter(doc, `nikahkit-moodboard-${slugifyCouple(state.coupleName)}.pdf`);
}

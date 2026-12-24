import { RundownItem } from "./types";

export function formatRupiah(amount: number): string {
  const isNeg = amount < 0;
  const abs = Math.round(Math.abs(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${isNeg ? "-" : ""}Rp${formatted}`;
}

export function formatRupiahShort(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1_000_000) {
    const millions = abs / 1_000_000;
    const clean = Number.isInteger(millions) ? millions.toString() : millions.toFixed(1).replace(".", ",");
    return `${sign}Rp${clean} juta`;
  }
  return formatRupiah(amount);
}

const BULAN_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const HARI_ID = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export function formatTanggalID(isoDate: string): string {
  if (!isoDate) return "Belum diatur";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  const monthName = BULAN_ID[monthIdx] ?? parts[1];
  return `${day} ${monthName} ${year}`;
}

export function formatTanggalLengkapID(isoDate: string): string {
  if (!isoDate) return "Belum diatur";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const utc = new Date(Date.UTC(y, m - 1, d));
  const dayName = HARI_ID[utc.getUTCDay()] ?? "";
  return `${dayName}, ${formatTanggalID(isoDate)}`;
}

export function isDarkHexColor(hex: string): boolean {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return false;
  // Relative luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.55;
}

export function diffDays(fromIso: string, toIso: string): number | null {
  if (!fromIso || !toIso) return null;
  const [fy, fm, fd] = fromIso.split("-").map(Number);
  const [ty, tm, td] = toIso.split("-").map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return null;
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function addDays(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

export function getCountdownLabel(todayIso: string, eventIso: string): {
  label: string;
  daysRemaining: number | null;
  status: "upcoming" | "today" | "done" | "unset";
} {
  if (!eventIso) {
    return { label: "Atur tanggal", daysRemaining: null, status: "unset" };
  }
  const d = diffDays(todayIso, eventIso);
  if (d === null) {
    return { label: "Atur tanggal", daysRemaining: null, status: "unset" };
  }
  if (d > 0) {
    return { label: `H-${d}`, daysRemaining: d, status: "upcoming" };
  }
  if (d === 0) {
    return { label: "Hari ini", daysRemaining: 0, status: "today" };
  }
  return { label: "Selesai", daysRemaining: null, status: "done" };
}

/**
 * Normalisasi nomor WhatsApp:
 * - Nomor Indonesia (08..., 628..., +628...) dinormalisasi menjadi 628...
 * - Kode negara lain (+65..., +60..., dll.) dipertahankan digitnya
 * - Nomor kosong atau kurang dari 8 digit dianggap tidak valid untuk draf WA
 */
export function normalizeWhatsAppNumber(raw: string): { valid: boolean; waDigits: string; display: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, waDigits: "", display: "" };

  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) {
    return { valid: false, waDigits: "", display: trimmed };
  }

  if (digits.startsWith("08")) {
    return { valid: true, waDigits: `62${digits.slice(1)}`, display: trimmed };
  }
  if (digits.startsWith("62")) {
    return { valid: true, waDigits: digits, display: trimmed };
  }
  if (hasPlus) {
    return { valid: true, waDigits: digits, display: trimmed };
  }
  if (digits.startsWith("8")) {
    return { valid: true, waDigits: `62${digits}`, display: trimmed };
  }
  return { valid: true, waDigits: digits, display: trimmed };
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Deteksi tumpang tindih kegiatan dalam satu acara.
 * Jika kegiatan berakhir tepat saat kegiatan berikutnya mulai (endTime === next.startTime),
 * TIDAK dianggap bertumpang tindih (F13).
 */
export function findOverlappingRundownIds(items: RundownItem[]): Set<string> {
  const sorted = [...items].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  const overlapping = new Set<string>();
  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i];
    const aStart = timeToMinutes(a.startTime);
    const aEnd = timeToMinutes(a.endTime);
    for (let j = i + 1; j < sorted.length; j++) {
      const b = sorted[j];
      const bStart = timeToMinutes(b.startTime);
      const bEnd = timeToMinutes(b.endTime);
      if (bStart < aEnd && bEnd > aStart) {
        overlapping.add(a.id);
        overlapping.add(b.id);
      }
    }
  }
  return overlapping;
}

export function sanitizeSpreadsheetCell(value: string): string {
  if (!value) return "";
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

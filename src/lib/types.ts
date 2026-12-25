export type ThemeName = "ivory-sage" | "rose" | "midnight";
export type HeroMotif = "leaf" | "floral" | "none";
export type PartySide = "Bersama" | "Pria" | "Wanita";

export type ActiveTab = "beranda" | "persiapan" | "keuangan" | "tamu" | "lainnya";

export type SubView =
  | "main"
  | "vendor"
  | "panitia"
  | "moodboard"
  | "seserahan"
  | "catatan"
  | "tema"
  | "perangkat"
  | "acara"
  | "admin-sim";

export type PersiapanSubTab = "checklist" | "dokumen" | "rundown";
export type KeuanganSubTab = "anggaran" | "bayar" | "tabungan" | "laporan";

export interface WeddingEvent {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD local date, empty string if belum pasti
  time: string; // HH:mm
  timezone: string;
  location: string;
}

export interface TaskItem {
  id: string;
  title: string;
  category: string;
  party: PartySide;
  eventId: string;
  offsetDays: number | null;
  dueDate: string; // YYYY-MM-DD or ""
  manualOverride: boolean;
  needsReview: boolean;
  completed: boolean;
  note: string;
  isTemplate: boolean;
}

export interface DocumentItem {
  id: string;
  title: string;
  eventId: string;
  party: "Pria" | "Wanita" | "Bersama";
  status: "Belum" | "Proses" | "Selesai";
  dueDate: string;
  note: string;
}

export interface RundownItem {
  id: string;
  eventId: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  title: string;
  location: string;
  pic: string;
  note: string;
}

export interface BudgetItem {
  id: string;
  name: string;
  category: "Venue" | "Katering" | "Dekorasi" | "Busana" | "Dokumentasi" | "Lainnya";
  eventId: string | "shared";
  planA: number | null;
  planB: number | null;
  agreedAmount: number | null;
  vendorId: string | null;
}

export type VendorStatus = "Penjajakan" | "Deal" | "Batal";

export interface VendorItem {
  id: string;
  name: string;
  category: "Venue" | "Katering" | "Dekorasi" | "Busana" | "Dokumentasi" | "Lainnya";
  phone: string;
  link: string;
  eventId: string | "shared";
  status: VendorStatus;
  quotedAmount: number | null;
  dealAmount: number | null;
  pros: string;
  cons: string;
  budgetItemId: string | null;
  imageUrl?: string;
  archived: boolean;
  note: string;
}

export interface InstallmentItem {
  id: string;
  vendorId: string;
  budgetItemId: string;
  title: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
}

export interface PaymentItem {
  id: string;
  installmentId: string | null;
  budgetItemId: string;
  vendorId: string | null;
  title: string;
  amount: number;
  paidAt: string; // YYYY-MM-DD
  source: "savings" | "other";
  idempotencyKey: string;
}

export interface SavingsEntry {
  id: string;
  type: "initial" | "deposit" | "withdrawal";
  amount: number;
  date: string;
  note: string;
  paymentId: string | null;
}

export interface GuestItem {
  id: string;
  name: string;
  group: string;
  phone: string; // stored as text preserving leading 0
  note: string;
  events: {
    eventId: string;
    pax: number;
  }[];
}

export interface GiftItem {
  id: string;
  name: string;
  party: "Pria" | "Wanita";
  quantity: number;
  unitPrice: number;
  actualAmount: number | null;
  purchased: boolean;
  link: string;
  budgetItemId: string | null;
  linkedPaymentId: string | null;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  eventId: string | "";
  updatedAt: string;
  version: number;
}

export interface InspirationItem {
  id: string;
  kind: "image" | "link";
  title: string;
  category: "Dekorasi" | "Busana" | "Seserahan" | "Lainnya";
  imageUrl?: string;
  externalUrl?: string;
  sizeKb?: number;
  note: string;
}

export interface CommitteeMember {
  id: string;
  name: string;
  role: string;
  eventId: string | "shared";
  phone: string;
  note: string;
}

export interface DeviceSession {
  id: string;
  label: string;
  lastSeen: string;
  current: boolean;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  publishedAt: string;
  dismissed?: boolean;
}

export interface WeddingState {
  coupleName: string;
  email: string;
  licenseStatus: "available" | "active" | "suspended";
  licenseClaimed: boolean;
  onboardingCompleted: boolean;
  theme: ThemeName;
  heroBgColor: string;
  heroMotif: HeroMotif;
  heroImageUrl?: string;
  profileImageUrl?: string;
  activePlan: "A" | "B";
  budgetCap: number;
  targetGuestCount: number;
  savingsTarget: number;
  savingsTargetDate: string;
  primaryEventId: string;
  waTemplate: string;
  events: WeddingEvent[];
  tasks: TaskItem[];
  documents: DocumentItem[];
  rundown: RundownItem[];
  budgetItems: BudgetItem[];
  vendors: VendorItem[];
  installments: InstallmentItem[];
  payments: PaymentItem[];
  savingsEntries: SavingsEntry[];
  guests: GuestItem[];
  gifts: GiftItem[];
  notes: NoteItem[];
  inspirations: InspirationItem[];
  committee: CommitteeMember[];
  sessions: DeviceSession[];
  announcements: Announcement[];
  simulatedToday: string; // YYYY-MM-DD (2027-05-09 for demo consistency)
}

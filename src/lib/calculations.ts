import { diffDays } from "./format";
import { BudgetItem, PaymentItem, SavingsEntry, TaskItem, WeddingState } from "./types";

export interface FinancialSummary {
  pagu: number;
  totalPlanA: number;
  totalPlanB: number;
  activeEstimateTotal: number;
  projectedTotal: number;
  totalAgreed: number;
  totalPaid: number;
  remainingBill: number;
  remainingObligation: number;
  remainingBudgetCap: number;
  isOverBudget: boolean;
  categoryBreakdown: {
    category: string;
    projected: number;
    percentOfCap: number;
  }[];
  savingsBalance: number;
  savingsShortfall: number;
  savingsMonthlyTarget: number | null; // null if target === 0 ("Belum diatur")
  monthsUntilSavingsTarget: number;
}

export function calculateFinancialSummary(state: WeddingState): FinancialSummary {
  const pagu = state.budgetCap;
  let totalPlanA = 0;
  let totalPlanB = 0;
  let activeEstimateTotal = 0;
  let projectedTotal = 0;
  let totalAgreed = 0;

  const catMap = new Map<string, number>();

  for (const item of state.budgetItems) {
    const a = item.planA ?? 0;
    const b = item.planB ?? 0;
    totalPlanA += a;
    totalPlanB += b;

    const activeEst = state.activePlan === "A" ? a : b;
    activeEstimateTotal += activeEst;

    // Proyeksi akhir memakai nilai kontrak/final jika ada, selain itu memakai estimasi aktif
    const projected = item.agreedAmount !== null ? item.agreedAmount : activeEst;
    projectedTotal += projected;

    if (item.agreedAmount !== null) {
      totalAgreed += item.agreedAmount;
    }

    if (projected > 0) {
      catMap.set(item.category, (catMap.get(item.category) ?? 0) + projected);
    }
  }

  const totalPaid = state.payments.reduce((sum, p) => sum + p.amount, 0);
  const remainingBill = Math.max(0, projectedTotal - totalPaid);
  const remainingObligation = Math.max(0, totalAgreed - totalPaid);
  const remainingBudgetCap = pagu - projectedTotal;
  const isOverBudget = remainingBudgetCap < 0;

  const categoryBreakdown = Array.from(catMap.entries()).map(([category, projected]) => ({
    category,
    projected,
    percentOfCap: pagu > 0 ? Math.round((projected / pagu) * 100) : 0,
  }));

  // Tabungan: saldo awal + setoran - penarikan
  const savingsBalance = state.savingsEntries.reduce((sum, entry) => {
    if (entry.type === "withdrawal") return sum - entry.amount;
    return sum + entry.amount;
  }, 0);

  const savingsShortfall = Math.max(0, state.savingsTarget - savingsBalance);

  let monthsUntilSavingsTarget = 1;
  if (state.savingsTargetDate && state.simulatedToday) {
    const [sy, sm] = state.simulatedToday.split("-").map(Number);
    const [ty, tm] = state.savingsTargetDate.split("-").map(Number);
    if (sy && sm && ty && tm) {
      const diff = (ty - sy) * 12 + (tm - sm) + 1; // termasuk bulan berjalan dan bulan target
      monthsUntilSavingsTarget = diff;
    }
  }

  let savingsMonthlyTarget: number | null = null;
  if (state.savingsTarget > 0) {
    if (monthsUntilSavingsTarget <= 0) {
      // Sudah lewat tanggal target: tampilkan kekurangan langsung
      savingsMonthlyTarget = savingsShortfall;
    } else {
      savingsMonthlyTarget = Math.ceil(savingsShortfall / monthsUntilSavingsTarget);
    }
  }

  return {
    pagu,
    totalPlanA,
    totalPlanB,
    activeEstimateTotal,
    projectedTotal,
    totalAgreed,
    totalPaid,
    remainingBill,
    remainingObligation,
    remainingBudgetCap,
    isOverBudget,
    categoryBreakdown,
    savingsBalance,
    savingsShortfall,
    savingsMonthlyTarget,
    monthsUntilSavingsTarget,
  };
}

export function getBudgetItemPaid(itemId: string, payments: PaymentItem[]): number {
  return payments.filter((p) => p.budgetItemId === itemId).reduce((s, p) => s + p.amount, 0);
}

export function getVendorFinancials(
  vendorId: string,
  budgetItems: BudgetItem[],
  payments: PaymentItem[],
  dealAmount: number | null
): { deal: number; paid: number; remaining: number } {
  const deal = dealAmount ?? 0;
  const linkedBudgetIds = new Set(
    budgetItems.filter((b) => b.vendorId === vendorId).map((b) => b.id)
  );
  const paid = payments
    .filter((p) => p.vendorId === vendorId || linkedBudgetIds.has(p.budgetItemId))
    .reduce((s, p) => s + p.amount, 0);
  const remaining = Math.max(0, deal - paid);
  return { deal, paid, remaining };
}

export interface ComputedReminder {
  id: string;
  sourceType: "task" | "installment";
  sourceId: string;
  title: string;
  subtitle: string;
  dueDate: string;
  bucket: "overdue" | "today" | "h1" | "h7";
  daysDiff: number;
  amount?: number;
}

export function computeInAppReminders(state: WeddingState): ComputedReminder[] {
  const today = state.simulatedToday;
  const reminders: ComputedReminder[] = [];
  const seen = new Set<string>();

  for (const task of state.tasks) {
    if (task.completed || !task.dueDate) continue;
    const d = diffDays(today, task.dueDate);
    if (d === null || d > 7) continue;
    const bucket = d < 0 ? "overdue" : d === 0 ? "today" : d === 1 ? "h1" : "h7";
    const key = `task:${task.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const ev = state.events.find((e) => e.id === task.eventId);
    reminders.push({
      id: key,
      sourceType: "task",
      sourceId: task.id,
      title: task.title,
      subtitle: `${ev?.name ?? "Umum"} · ${task.category}`,
      dueDate: task.dueDate,
      bucket,
      daysDiff: d,
    });
  }

  for (const inst of state.installments) {
    const remaining = inst.amount - inst.paidAmount;
    if (remaining <= 0 || !inst.dueDate) continue;
    const d = diffDays(today, inst.dueDate);
    if (d === null || d > 7) continue;
    const bucket = d < 0 ? "overdue" : d === 0 ? "today" : d === 1 ? "h1" : "h7";
    const key = `inst:${inst.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const vendor = state.vendors.find((v) => v.id === inst.vendorId);
    reminders.push({
      id: key,
      sourceType: "installment",
      sourceId: inst.id,
      title: inst.title,
      subtitle: vendor ? vendor.name : "Tagihan vendor",
      dueDate: inst.dueDate,
      bucket,
      daysDiff: d,
      amount: remaining,
    });
  }

  return reminders.sort((a, b) => a.daysDiff - b.daysDiff);
}

export function getTaskStats(tasks: TaskItem[], eventFilter: string = "all") {
  const filtered = eventFilter === "all" ? tasks : tasks.filter((t) => t.eventId === eventFilter);
  const total = filtered.length;
  const completed = filtered.filter((t) => t.completed).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, percent };
}

export function getSavingsBalance(entries: SavingsEntry[]): number {
  return entries.reduce((sum, e) => (e.type === "withdrawal" ? sum - e.amount : sum + e.amount), 0);
}

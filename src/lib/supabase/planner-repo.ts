"use client";

import { PRD_TASK_TEMPLATES } from "@/lib/demo-data";
import { addDays } from "@/lib/format";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import {
  Announcement,
  BudgetItem,
  CommitteeMember,
  DeviceSession,
  DocumentItem,
  GiftItem,
  GuestItem,
  HeroMotif,
  InspirationItem,
  InstallmentItem,
  NoteItem,
  PartySide,
  PaymentItem,
  RundownItem,
  SavingsEntry,
  TaskItem,
  ThemeName,
  VendorItem,
  WeddingEvent,
  WeddingState,
} from "@/lib/types";

export interface LoadedSupabaseContext {
  weddingId: string;
  userId: string;
  licenseId: string;
  state: WeddingState;
}

export function createEmptyWeddingState(email: string): WeddingState {
  const today = new Date().toISOString().slice(0, 10);
  return {
    coupleName: "Pasangan",
    email,
    licenseStatus: "active",
    licenseClaimed: true,
    onboardingCompleted: false,
    theme: "ivory-sage",
    heroBgColor: "#E2EBE3",
    heroMotif: "leaf",
    activePlan: "A",
    budgetCap: 0,
    targetGuestCount: 0,
    savingsTarget: 0,
    savingsTargetDate: "",
    primaryEventId: "",
    waTemplate:
      "Halo {nama}, dengan penuh syukur kami mengundangmu ke acara {acara} pada {tanggal} di {tempat}. Kehadiran dan doa restumu sangat berarti bagi kami.",
    events: [],
    tasks: [],
    documents: [],
    rundown: [],
    budgetItems: [],
    vendors: [],
    installments: [],
    payments: [],
    savingsEntries: [],
    guests: [],
    gifts: [],
    notes: [],
    inspirations: [],
    committee: [],
    sessions: [],
    announcements: [],
    simulatedToday: today,
  };
}

export async function fetchPlannerStateFromSupabase(): Promise<LoadedSupabaseContext | null> {
  const supabase = createBrowserSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: wedding, error: wErr } = await supabase
    .from("weddings")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (wErr || !wedding) return null;

  const wId = wedding.id as string;

  const [
    eventsRes,
    tasksRes,
    docsRes,
    rundownRes,
    vendorsRes,
    budgetRes,
    installmentsRes,
    paymentsRes,
    savingsRes,
    guestsRes,
    guestEventsRes,
    giftsRes,
    notesRes,
    inspirationsRes,
    committeeRes,
    sessionsRes,
    announcementsRes,
    dismissalsRes,
  ] = await Promise.all([
    supabase.from("events").select("*").eq("wedding_id", wId).order("created_at", { ascending: true }),
    supabase.from("tasks").select("*").eq("wedding_id", wId).order("created_at", { ascending: false }),
    supabase.from("documents").select("*").eq("wedding_id", wId).order("created_at", { ascending: false }),
    supabase.from("rundown_items").select("*").eq("wedding_id", wId).order("start_time", { ascending: true }),
    supabase.from("vendors").select("*").eq("wedding_id", wId).order("created_at", { ascending: false }),
    supabase.from("budget_items").select("*").eq("wedding_id", wId).order("created_at", { ascending: true }),
    supabase.from("installments").select("*").eq("wedding_id", wId).order("due_date", { ascending: true }),
    supabase.from("payments").select("*").eq("wedding_id", wId).order("paid_at", { ascending: false }),
    supabase.from("savings_entries").select("*").eq("wedding_id", wId).order("date", { ascending: true }),
    supabase.from("guests").select("*").eq("wedding_id", wId).order("created_at", { ascending: false }),
    supabase.from("guest_events").select("*").eq("wedding_id", wId),
    supabase.from("gifts").select("*").eq("wedding_id", wId).order("created_at", { ascending: false }),
    supabase.from("notes").select("*").eq("wedding_id", wId).order("updated_at", { ascending: false }),
    supabase.from("inspirations").select("*").eq("wedding_id", wId).order("created_at", { ascending: false }),
    supabase.from("committee_members").select("*").eq("wedding_id", wId).order("created_at", { ascending: true }),
    supabase
      .from("device_sessions")
      .select("id, device_label, last_seen")
      .eq("license_id", wedding.license_id)
      .is("revoked_at", null),
    supabase
      .from("announcements")
      .select("id, title, body, published_at")
      .eq("is_published", true)
      .order("published_at", { ascending: false }),
    supabase.from("announcement_dismissals").select("announcement_id").eq("wedding_id", wId),
  ]);

  const dismissedIds = new Set((dismissalsRes.data ?? []).map((d) => d.announcement_id as string));

  const guestEventsByGuest = new Map<string, { eventId: string; pax: number }[]>();
  for (const ge of guestEventsRes.data ?? []) {
    const list = guestEventsByGuest.get(ge.guest_id) ?? [];
    list.push({ eventId: ge.event_id, pax: ge.pax });
    guestEventsByGuest.set(ge.guest_id, list);
  }

  const events: WeddingEvent[] = (eventsRes.data ?? []).map((e) => ({
    id: e.id,
    name: e.name,
    date: e.event_date ?? "",
    time: e.event_time ?? "09:00",
    timezone: e.timezone ?? "WIB",
    location: e.location ?? "",
  }));

  const tasks: TaskItem[] = (tasksRes.data ?? []).map((t) => ({
    id: t.id,
    title: t.title,
    category: t.category,
    party: (t.party as PartySide) || "Bersama",
    eventId: t.event_id ?? "",
    offsetDays: t.offset_days,
    dueDate: t.due_date ?? "",
    manualOverride: Boolean(t.manual_override),
    needsReview: Boolean(t.needs_review),
    completed: Boolean(t.completed),
    note: t.note ?? "",
    isTemplate: Boolean(t.is_template),
  }));

  const documents: DocumentItem[] = (docsRes.data ?? []).map((d) => ({
    id: d.id,
    title: d.title,
    eventId: d.event_id ?? "",
    party: d.party,
    status: d.status,
    dueDate: d.due_date ?? "",
    note: d.note ?? "",
  }));

  const rundown: RundownItem[] = (rundownRes.data ?? []).map((r) => ({
    id: r.id,
    eventId: r.event_id,
    startTime: r.start_time,
    endTime: r.end_time,
    title: r.title,
    location: r.location ?? "",
    pic: r.pic ?? "",
    note: r.note ?? "",
  }));

  const budgetItems: BudgetItem[] = (budgetRes.data ?? []).map((b) => ({
    id: b.id,
    name: b.name,
    category: b.category,
    eventId: b.event_id ?? "shared",
    planA: b.plan_a !== null ? Number(b.plan_a) : null,
    planB: b.plan_b !== null ? Number(b.plan_b) : null,
    agreedAmount: b.agreed_amount !== null ? Number(b.agreed_amount) : null,
    vendorId: b.vendor_id ?? null,
  }));

  const vendors: VendorItem[] = (vendorsRes.data ?? []).map((v) => ({
    id: v.id,
    name: v.name,
    category: v.category,
    phone: v.phone ?? "",
    link: v.link ?? "",
    eventId: v.event_id ?? "shared",
    status: v.status,
    quotedAmount: v.quoted_amount !== null && v.quoted_amount !== undefined ? Number(v.quoted_amount) : null,
    dealAmount: v.deal_amount !== null ? Number(v.deal_amount) : null,
    pros: v.pros ?? "",
    cons: v.cons ?? "",
    budgetItemId: budgetItems.find((b) => b.vendorId === v.id)?.id ?? null,
    imageUrl: v.image_path ? `/api/media/${v.image_path}` : undefined,
    archived: Boolean(v.archived),
    note: v.note ?? "",
  }));

  const installments: InstallmentItem[] = (installmentsRes.data ?? []).map((i) => ({
    id: i.id,
    vendorId: i.vendor_id ?? "",
    budgetItemId: i.budget_item_id,
    title: i.title,
    dueDate: i.due_date,
    amount: Number(i.amount),
    paidAmount: Number(i.paid_amount),
  }));

  const payments: PaymentItem[] = (paymentsRes.data ?? []).map((p) => ({
    id: p.id,
    installmentId: p.installment_id ?? null,
    budgetItemId: p.budget_item_id,
    vendorId: p.vendor_id ?? null,
    title: p.title,
    amount: Number(p.amount),
    paidAt: p.paid_at,
    source: p.source,
    idempotencyKey: p.idempotency_key,
  }));

  const savingsEntries: SavingsEntry[] = (savingsRes.data ?? []).map((s) => ({
    id: s.id,
    type: s.type,
    amount: Number(s.amount),
    date: s.date,
    note: s.note ?? "",
    paymentId: s.payment_id ?? null,
  }));

  const guests: GuestItem[] = (guestsRes.data ?? []).map((g) => ({
    id: g.id,
    name: g.name,
    group: g.group_name ?? "Umum",
    phone: g.phone ?? "",
    note: g.note ?? "",
    events: guestEventsByGuest.get(g.id) ?? [],
  }));

  const gifts: GiftItem[] = (giftsRes.data ?? []).map((gf) => ({
    id: gf.id,
    name: gf.name,
    party: gf.party,
    quantity: Number(gf.quantity),
    unitPrice: Number(gf.unit_price),
    actualAmount: gf.actual_amount !== null ? Number(gf.actual_amount) : null,
    purchased: Boolean(gf.purchased),
    link: gf.link ?? "",
    budgetItemId: gf.budget_item_id ?? null,
    linkedPaymentId: gf.linked_payment_id ?? null,
  }));

  const notes: NoteItem[] = (notesRes.data ?? []).map((n) => ({
    id: n.id,
    title: n.title,
    content: n.content ?? "",
    eventId: n.event_id ?? "",
    updatedAt: n.updated_at,
    version: Number(n.version),
  }));

  const inspirations: InspirationItem[] = (inspirationsRes.data ?? []).map((ins) => ({
    id: ins.id,
    kind: ins.kind,
    title: ins.title,
    category: ins.category,
    imageUrl: ins.object_path ? `/api/media/${ins.object_path}` : undefined,
    externalUrl: ins.external_url ?? undefined,
    sizeKb: ins.size_kb ?? undefined,
    note: ins.note ?? "",
  }));

  const committee: CommitteeMember[] = (committeeRes.data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    role: c.role,
    eventId: c.event_id ?? "shared",
    phone: c.phone ?? "",
    note: c.note ?? "",
  }));

  const sessions: DeviceSession[] = (sessionsRes.data ?? []).map((s, idx) => ({
    id: s.id,
    label: s.device_label,
    lastSeen: new Date(s.last_seen).toLocaleString("id-ID"),
    current: idx === 0,
  }));

  const announcements: Announcement[] = (announcementsRes.data ?? []).map((a) => ({
    id: a.id,
    title: a.title,
    body: a.body,
    publishedAt: String(a.published_at).slice(0, 10),
    dismissed: dismissedIds.has(a.id),
  }));

  const todayLocal = new Date().toISOString().slice(0, 10);

  return {
    weddingId: wId,
    userId: user.id,
    licenseId: wedding.license_id,
    state: {
      coupleName: wedding.couple_name,
      email: user.email ?? "",
      licenseStatus: "active",
      licenseClaimed: true,
      onboardingCompleted: Boolean(wedding.onboarding_completed),
      theme: (wedding.theme as ThemeName) || "ivory-sage",
      heroBgColor: wedding.hero_bg_color || "#E2EBE3",
      heroMotif: (wedding.hero_motif as HeroMotif) || "leaf",
      heroImageUrl: wedding.hero_image_path
        ? `/api/media/${wedding.hero_image_path}`
        : undefined,
      profileImageUrl: wedding.profile_image_path
        ? `/api/media/${wedding.profile_image_path}`
        : undefined,
      activePlan: (wedding.active_plan as "A" | "B") || "A",
      budgetCap: Number(wedding.budget_cap ?? 0),
      targetGuestCount: Number(wedding.target_guest_count ?? 0),
      savingsTarget: Number(wedding.savings_target ?? 0),
      savingsTargetDate: wedding.savings_target_date ?? "",
      primaryEventId: wedding.primary_event_id ?? events[0]?.id ?? "",
      waTemplate: wedding.wa_template,
      events,
      tasks,
      documents,
      rundown,
      budgetItems,
      vendors,
      installments,
      payments,
      savingsEntries,
      guests,
      gifts,
      notes,
      inspirations,
      committee,
      sessions,
      announcements,
      simulatedToday: todayLocal,
    },
  };
}

export async function createOnboardingEventAndTemplates(
  weddingId: string,
  payload: {
    coupleName: string;
    primaryEventName: string;
    primaryEventDate: string;
    timezone: string;
    location: string;
    budgetCap: number;
    targetGuestCount: number;
  }
) {
  const supabase = createBrowserSupabaseClient();
  const { data: ev, error: evErr } = await supabase
    .from("events")
    .insert({
      wedding_id: weddingId,
      name: payload.primaryEventName,
      event_date: payload.primaryEventDate || null,
      event_time: "09:00",
      timezone: payload.timezone,
      location: payload.location,
    })
    .select("*")
    .single();

  if (evErr || !ev) throw new Error("Gagal membuat acara utama.");

  await supabase
    .from("weddings")
    .update({
      couple_name: payload.coupleName,
      budget_cap: payload.budgetCap,
      target_guest_count: payload.targetGuestCount,
      primary_event_id: ev.id,
      onboarding_completed: true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", weddingId);

  const taskRows = PRD_TASK_TEMPLATES.map((tpl) => ({
    wedding_id: weddingId,
    event_id: ev.id,
    template_key: tpl.key,
    offset_days: tpl.offsetDays,
    title: tpl.title,
    category: tpl.category,
    due_date: payload.primaryEventDate
      ? addDays(payload.primaryEventDate, tpl.offsetDays)
      : null,
    manual_override: false,
    needs_review: false,
    completed: false,
    is_template: true,
  }));

  await supabase.from("tasks").insert(taskRows);
}

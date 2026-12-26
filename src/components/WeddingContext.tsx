"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { createInitialDemoState, PRD_TASK_TEMPLATES } from "@/lib/demo-data";
import { addDays } from "@/lib/format";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isDemoModeAllowed, isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createEmptyWeddingState,
  createOnboardingEventAndTemplates,
  fetchPlannerStateFromSupabase,
} from "@/lib/supabase/planner-repo";
import {
  ActiveTab,
  BudgetItem,
  CommitteeMember,
  DeviceSession,
  DocumentItem,
  GiftItem,
  GuestItem,
  HeroMotif,
  InspirationItem,
  KeuanganSubTab,
  NoteItem,
  PersiapanSubTab,
  RundownItem,
  SavingsEntry,
  SubView,
  TaskItem,
  ThemeName,
  VendorItem,
  WeddingEvent,
  WeddingState,
} from "@/lib/types";

export type AuthScreenMode =
  | "loading"
  | "login"
  | "forgot-password"
  | "buyer-help"
  | "activate"
  | "device-limit"
  | "onboarding"
  | "suspended"
  | "app";

interface WeddingContextValue {
  state: WeddingState;
  isLiveSupabase: boolean;
  demoModeAllowed: boolean;
  weddingId: string | null;
  userId: string | null;
  pendingDeviceSessions: DeviceSession[];
  authMode: AuthScreenMode;
  setAuthMode: (mode: AuthScreenMode) => void;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  subView: SubView;
  setSubView: (view: SubView) => void;
  persiapanTab: PersiapanSubTab;
  setPersiapanTab: (tab: PersiapanSubTab) => void;
  keuanganTab: KeuanganSubTab;
  setKeuanganTab: (tab: KeuanganSubTab) => void;
  selectedEventFilter: string;
  setSelectedEventFilter: (id: string) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  showGuideModal: boolean;
  setShowGuideModal: (val: boolean) => void;
  isOfflineSim: boolean;
  setIsOfflineSim: (val: boolean) => void;

  navigateToPersiapan: (sub: PersiapanSubTab, eventId?: string) => void;
  navigateToKeuangan: (sub: KeuanganSubTab) => void;
  navigateToLainnyaSub: (sub: SubView) => void;

  // Auth & Session
  loginWithSupabase: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginDemo: (email: string) => void;
  simulateThirdDeviceLogin: () => void;
  replaceDeviceSession: (sessionIdToRemove: string) => Promise<void>;
  claimCode: (code: string) => Promise<{ ok: boolean; error?: string }>;
  completeOnboarding: (payload: {
    coupleName: string;
    primaryEventName: string;
    primaryEventDate: string;
    timezone: string;
    location: string;
    budgetCap: number;
    targetGuestCount: number;
  }) => Promise<void>;
  logout: () => Promise<void>;
  resetDemoData: () => void;
  refreshFromServer: () => Promise<void>;

  // Mutators
  setTheme: (theme: ThemeName) => Promise<void>;
  updateHeroCustomization: (payload: {
    coupleName?: string;
    heroBgColor?: string;
    heroMotif?: HeroMotif;
  }) => Promise<void>;
  updateWeddingProfile: (payload: {
    coupleName: string;
    budgetCap: number;
    targetGuestCount: number;
    primaryEventId: string;
  }) => Promise<void>;
  updateProfilePhoto: (uploadBlob: Blob | null, previewDataUrl?: string) => Promise<{ ok: boolean; error?: string }>;
  updateHeroImage: (uploadBlob: Blob | null, previewDataUrl?: string) => Promise<{ ok: boolean; error?: string }>;
  setActivePlan: (plan: "A" | "B") => Promise<void>;
  setBudgetCap: (cap: number) => Promise<void>;
  setSimulatedToday: (dateIso: string) => void;

  toggleTask: (taskId: string) => Promise<void>;
  addTask: (task: Omit<TaskItem, "id" | "needsReview" | "isTemplate">) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  generateTemplateTasksForEvent: (eventId: string) => Promise<void>;
  updateEventDate: (eventId: string, newDate: string) => Promise<void>;
  addEvent: (ev: Omit<WeddingEvent, "id">) => Promise<void>;
  updateEvent: (ev: WeddingEvent) => Promise<void>;
  deleteEvent: (eventId: string) => Promise<void>;
  dismissAnnouncement: (id: string) => Promise<void>;

  addDocument: (doc: Omit<DocumentItem, "id">) => Promise<void>;
  updateDocumentStatus: (id: string, status: DocumentItem["status"]) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;

  addRundownItem: (item: Omit<RundownItem, "id">) => Promise<void>;
  deleteRundownItem: (id: string) => Promise<void>;

  addBudgetItem: (item: Omit<BudgetItem, "id">) => Promise<{ ok: boolean; error?: string }>;
  updateBudgetItem: (item: BudgetItem) => Promise<{ ok: boolean; error?: string }>;
  deleteBudgetItem: (id: string) => Promise<{ ok: boolean; error?: string }>;
  recordPayment: (payload: {
    budgetItemId: string;
    vendorId: string | null;
    installmentId: string | null;
    title: string;
    amount: number;
    paidAt: string;
    source: "savings" | "other";
    idempotencyKey: string;
  }) => Promise<{ ok: boolean; error?: string }>;

  addSavingsEntry: (entry: Omit<SavingsEntry, "id" | "paymentId">) => Promise<void>;
  updateSavingsGoal: (target: number, targetDate: string) => Promise<void>;

  addVendor: (vendor: Omit<VendorItem, "id" | "archived">) => Promise<void>;
  updateVendor: (vendor: VendorItem) => Promise<void>;
  archiveOrDeleteVendor: (vendorId: string) => Promise<void>;

  addGuest: (guest: Omit<GuestItem, "id">) => Promise<void>;
  bulkImportGuests: (rows: Omit<GuestItem, "id">[]) => Promise<void>;
  deleteGuest: (guestId: string) => Promise<void>;
  updateWaTemplate: (tpl: string) => Promise<void>;

  addGift: (gift: Omit<GiftItem, "id">) => Promise<void>;
  toggleGiftPurchased: (giftId: string) => Promise<void>;
  deleteGift: (giftId: string) => Promise<void>;

  saveNote: (note: {
    id?: string;
    title: string;
    content: string;
    eventId: string;
    expectedVersion?: number;
  }) => Promise<{ ok: boolean; conflict?: boolean }>;
  deleteNote: (id: string) => Promise<void>;
  simulateRemoteNoteEdit: (noteId: string) => void;

  addInspiration: (
    item: Omit<InspirationItem, "id"> & { uploadBlob?: Blob }
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteInspiration: (id: string) => Promise<void>;

  addCommitteeMember: (member: Omit<CommitteeMember, "id">) => Promise<void>;
  deleteCommitteeMember: (id: string) => Promise<void>;

  // Demo-only admin sim
  toggleLicenseSuspend: (suspend: boolean) => void;
  publishAdminAnnouncement: (title: string, body: string) => void;
}

const WeddingContext = createContext<WeddingContextValue | null>(null);

export function WeddingProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isStandaloneRoute =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/reset-password") ||
    pathname.startsWith("/offline");

  const supabaseReady = isSupabaseConfigured();
  const demoAllowed = isDemoModeAllowed();
  const isLiveSupabase = supabaseReady && !demoAllowed;

  const [state, setState] = useState<WeddingState>(() =>
    isLiveSupabase ? createEmptyWeddingState("") : createInitialDemoState()
  );
  const [weddingId, setWeddingId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [pendingDeviceSessions, setPendingDeviceSessions] = useState<DeviceSession[]>([]);

  const [authMode, setAuthMode] = useState<AuthScreenMode>(
    isLiveSupabase ? "loading" : "login"
  );
  const [activeTab, setActiveTabState] = useState<ActiveTab>("beranda");
  const [subView, setSubView] = useState<SubView>("main");
  const [persiapanTab, setPersiapanTab] = useState<PersiapanSubTab>("checklist");
  const [keuanganTab, setKeuanganTab] = useState<KeuanganSubTab>("anggaran");
  const [selectedEventFilter, setSelectedEventFilter] = useState<string>("all");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [isOfflineSim, setIsOfflineSim] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const syncLiveSessionAndPlanner = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    if (!isLiveSupabase) return { ok: true };
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.status === 401) {
        setAuthMode("login");
        return { ok: false, error: "Sesi belum masuk." };
      }
      const data = await res.json();
      if (data.isAdmin) {
        if (!window.location.pathname.startsWith("/admin")) {
          window.location.href = "/admin";
        }
        return { ok: true };
      }
      if (!data.ok) {
        if (data.code === "NEEDS_ACTIVATION") {
          setAuthMode("activate");
          return { ok: true };
        }
        if (data.code === "SUSPENDED") {
          setAuthMode("suspended");
          return { ok: true };
        }
        if (data.code === "DEVICE_LIMIT_REACHED") {
          const mapped: DeviceSession[] = (data.sessions ?? []).map(
            (s: { id: string; device_label: string; last_seen: string }) => ({
              id: s.id,
              label: s.device_label,
              lastSeen: new Date(s.last_seen).toLocaleString("id-ID"),
              current: false,
            })
          );
          setPendingDeviceSessions(mapped);
          setAuthMode("device-limit");
          return { ok: true };
        }
        setAuthMode("login");
        return {
          ok: false,
          error:
            data.code === "NO_LICENSE"
              ? "Akun ini belum memiliki lisensi pembeli atau belum terdaftar sebagai Admin."
              : data.error || "Gagal memeriksa lisensi.",
        };
      }

      const loaded = await fetchPlannerStateFromSupabase();
      if (!loaded) {
        setAuthMode("activate");
        return { ok: true };
      }
      setWeddingId(loaded.weddingId);
      setUserId(loaded.userId);
      setState(loaded.state);
      setAuthMode(loaded.state.onboardingCompleted ? "app" : "onboarding");
      return { ok: true };
    } catch {
      if (!navigator.onLine) {
        setIsOfflineSim(true);
      } else {
        setAuthMode("login");
      }
      return { ok: false, error: "Tidak dapat terhubung ke server." };
    }
  }, [isLiveSupabase]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", state.theme);
  }, [state.theme]);

  useEffect(() => {
    if (!isLiveSupabase || isStandaloneRoute) return;
    syncLiveSessionAndPlanner();
  }, [isLiveSupabase, isStandaloneRoute, syncLiveSessionAndPlanner]);

  useEffect(() => {
    if (!isLiveSupabase || isStandaloneRoute) return;

    const handleFocus = () => {
      if (authMode === "app") {
        syncLiveSessionAndPlanner();
      }
    };
    const handleOffline = () => setIsOfflineSim(true);
    const handleOnline = () => {
      setIsOfflineSim(false);
      if (authMode === "app") syncLiveSessionAndPlanner();
    };

    window.addEventListener("focus", handleFocus);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [isLiveSupabase, isStandaloneRoute, syncLiveSessionAndPlanner, authMode]);

  const setActiveTab = (tab: ActiveTab) => {
    setActiveTabState(tab);
    setSubView("main");
  };

  const navigateToPersiapan = (sub: PersiapanSubTab, eventId?: string) => {
    setActiveTabState("persiapan");
    setSubView("main");
    setPersiapanTab(sub);
    if (eventId) setSelectedEventFilter(eventId);
  };

  const navigateToKeuangan = (sub: KeuanganSubTab) => {
    setActiveTabState("keuangan");
    setSubView("main");
    setKeuanganTab(sub);
  };

  const navigateToLainnyaSub = (sub: SubView) => {
    setActiveTabState("lainnya");
    setSubView(sub);
  };

  const loginWithSupabase = async (email: string, password: string) => {
    if (!supabaseReady) {
      return { ok: false, error: "Konfigurasi Supabase belum tersedia." };
    }
    const supabase = createBrowserSupabaseClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("email not confirmed")) {
        return {
          ok: false,
          error: "Email belum dikonfirmasi. Buka tautan konfirmasi di email atau aktifkan Auto Confirm User di Supabase.",
        };
      }
      if (msg.includes("invalid api key")) {
        return { ok: false, error: "Kunci API Supabase di .env.local belum sesuai." };
      }
      return { ok: false, error: "Email atau kata sandi belum sesuai." };
    }
    const syncRes = await syncLiveSessionAndPlanner();
    if (!syncRes.ok) {
      return { ok: false, error: syncRes.error };
    }
    return { ok: true };
  };

  const loginDemo = (email: string) => {
    if (!demoAllowed) return;
    if (state.licenseStatus === "suspended") {
      setAuthMode("suspended");
      return;
    }
    if (!state.licenseClaimed) {
      setAuthMode("activate");
      return;
    }
    if (!state.onboardingCompleted) {
      setAuthMode("onboarding");
      return;
    }
    setState((prev) => ({ ...prev, email: email.trim() || prev.email }));
    setAuthMode("app");
    setActiveTab("beranda");
    showToast("Masuk ke sesi demo Rani & Dimas");
  };

  const simulateThirdDeviceLogin = () => {
    if (!demoAllowed) return;
    setAuthMode("device-limit");
  };

  const replaceDeviceSession = async (sessionIdToRemove: string) => {
    if (isLiveSupabase) {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ replaceSessionId: sessionIdToRemove }),
      });
      const data = await res.json();
      if (data.ok) {
        await syncLiveSessionAndPlanner();
        showToast("Perangkat lama dikeluarkan. Perangkat ini aktif.");
      } else {
        showToast(data.error || "Gagal mengganti perangkat.");
      }
      return;
    }

    setState((prev) => ({
      ...prev,
      sessions: [
        ...prev.sessions
          .filter((s) => s.id !== sessionIdToRemove)
          .map((s) => ({ ...s, current: false })),
        {
          id: `sess-${Date.now()}`,
          label: "Perangkat Ini · Browser Aktif",
          lastSeen: "Aktif sekarang",
          current: true,
        },
      ],
    }));
    setAuthMode("app");
    setActiveTab("beranda");
    showToast("Sesi lama dikeluarkan. Perangkat ini aktif.");
  };

  const claimCode = async (code: string) => {
    if (isLiveSupabase) {
      const res = await fetch("/api/auth/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        return {
          ok: false,
          error: data.error || "Kode belum bisa digunakan. Periksa kode dan email pembelian.",
        };
      }
      await syncLiveSessionAndPlanner();
      showToast("Lisensi aktif");
      return { ok: true };
    }

    const clean = code.trim().toUpperCase();
    if (clean === "NIKAH-DEMO-2027" || clean.startsWith("NK-")) {
      setState((prev) => ({ ...prev, licenseClaimed: true, licenseStatus: "active" }));
      setAuthMode(state.onboardingCompleted ? "app" : "onboarding");
      showToast("Lisensi aktif");
      return { ok: true };
    }
    return {
      ok: false,
      error: "Kode belum bisa digunakan. Periksa kode dan email pembelian.",
    };
  };

  const completeOnboarding: WeddingContextValue["completeOnboarding"] = async (payload) => {
    if (isLiveSupabase && weddingId) {
      await createOnboardingEventAndTemplates(weddingId, payload);
      await syncLiveSessionAndPlanner();
      setShowGuideModal(true);
      showToast("Tersimpan · Planner siap digunakan");
      return;
    }

    const primaryId = state.primaryEventId || "ev-akad";
    setState((prev) => {
      const updatedEvents = prev.events.map((ev, idx) =>
        idx === 0 || ev.id === primaryId
          ? {
              ...ev,
              name: payload.primaryEventName || ev.name,
              date: payload.primaryEventDate,
              timezone: payload.timezone || ev.timezone,
              location: payload.location || ev.location,
            }
          : ev
      );
      return {
        ...prev,
        coupleName: payload.coupleName || prev.coupleName,
        budgetCap: payload.budgetCap > 0 ? payload.budgetCap : prev.budgetCap,
        targetGuestCount:
          payload.targetGuestCount > 0 ? payload.targetGuestCount : prev.targetGuestCount,
        onboardingCompleted: true,
        events: updatedEvents,
      };
    });
    setAuthMode("app");
    setActiveTab("beranda");
    setShowGuideModal(true);
    showToast("Tersimpan · Planner siap digunakan");
  };

  const logout = async () => {
    if (isLiveSupabase) {
      await fetch("/api/auth/session", { method: "DELETE" });
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.filter((k) => k.includes("api")).map((k) => caches.delete(k)));
      }
      setWeddingId(null);
      setUserId(null);
      setState(createEmptyWeddingState(""));
    }
    setAuthMode("login");
    setActiveTabState("beranda");
    setSubView("main");
  };

  const resetDemoData = () => {
    if (!demoAllowed) return;
    setState(createInitialDemoState());
    showToast("Data simulasi dikembalikan ke kondisi awal");
  };

  const refreshFromServer = async () => {
    if (isLiveSupabase) {
      await syncLiveSessionAndPlanner();
    }
  };

  const setTheme = async (theme: ThemeName) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("weddings")
        .update({ theme, updated_at: new Date().toISOString() })
        .eq("id", weddingId);
      if (error) {
        showToast("Gagal menyimpan tema.");
        return;
      }
    }
    setState((prev) => ({ ...prev, theme }));
    showToast("Tersimpan");
  };

  const updateHeroCustomization: WeddingContextValue["updateHeroCustomization"] = async (
    payload
  ) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const patch: Record<string, string> = { updated_at: new Date().toISOString() };
      if (payload.coupleName !== undefined) patch.couple_name = payload.coupleName;
      if (payload.heroBgColor !== undefined) patch.hero_bg_color = payload.heroBgColor;
      if (payload.heroMotif !== undefined) patch.hero_motif = payload.heroMotif;
      const { error } = await supabase.from("weddings").update(patch).eq("id", weddingId);
      if (error) {
        showToast("Gagal menyimpan personalisasi.");
        return;
      }
    }
    setState((prev) => ({
      ...prev,
      coupleName: payload.coupleName !== undefined ? payload.coupleName : prev.coupleName,
      heroBgColor: payload.heroBgColor !== undefined ? payload.heroBgColor : prev.heroBgColor,
      heroMotif: payload.heroMotif !== undefined ? payload.heroMotif : prev.heroMotif,
    }));
    showToast("Tersimpan");
  };

  const updateWeddingProfile: WeddingContextValue["updateWeddingProfile"] = async (payload) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("weddings")
        .update({
          couple_name: payload.coupleName,
          budget_cap: payload.budgetCap,
          target_guest_count: payload.targetGuestCount,
          primary_event_id: payload.primaryEventId || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", weddingId);
      if (error) {
        showToast("Gagal menyimpan profil pernikahan.");
        return;
      }
    }
    setState((prev) => ({
      ...prev,
      coupleName: payload.coupleName,
      budgetCap: payload.budgetCap,
      targetGuestCount: payload.targetGuestCount,
      primaryEventId: payload.primaryEventId || prev.primaryEventId,
    }));
    showToast("Profil pernikahan tersimpan");
  };

  const updateProfilePhoto: WeddingContextValue["updateProfilePhoto"] = async (
    uploadBlob,
    previewDataUrl
  ) => {
    if (isLiveSupabase && weddingId && userId) {
      const supabase = createBrowserSupabaseClient();
      const prevUrl = state.profileImageUrl;
      const prevPath = prevUrl?.startsWith("/api/media/") ? prevUrl.replace("/api/media/", "") : null;

      if (!uploadBlob) {
        const { error } = await supabase
          .from("weddings")
          .update({ profile_image_path: null, updated_at: new Date().toISOString() })
          .eq("id", weddingId);
        if (error) return { ok: false, error: "Gagal menghapus foto profil." };
        if (prevPath) {
          await supabase.storage.from("wedding-media").remove([prevPath]);
        }
        setState((prev) => ({ ...prev, profileImageUrl: undefined }));
        showToast("Foto profil dikembalikan ke default");
        return { ok: true };
      }

      const newPath = `${userId}/profile-${Date.now()}.jpg`;
      const { error: upErr } = await supabase.storage
        .from("wedding-media")
        .upload(newPath, uploadBlob, { contentType: "image/jpeg", upsert: false });
      if (upErr) {
        return { ok: false, error: "Gagal mengunggah foto profil ke penyimpanan privat." };
      }

      const { error: updErr } = await supabase
        .from("weddings")
        .update({ profile_image_path: newPath, updated_at: new Date().toISOString() })
        .eq("id", weddingId);
      if (updErr) {
        await supabase.storage.from("wedding-media").remove([newPath]);
        return { ok: false, error: "Gagal menyimpan path foto profil." };
      }

      if (prevPath) {
        await supabase.storage.from("wedding-media").remove([prevPath]);
      }

      setState((prev) => ({ ...prev, profileImageUrl: `/api/media/${newPath}` }));
      showToast("Foto profil tersimpan");
      return { ok: true };
    }

    setState((prev) => ({
      ...prev,
      profileImageUrl: uploadBlob ? previewDataUrl : undefined,
    }));
    showToast(uploadBlob ? "Foto profil tersimpan" : "Foto profil dikembalikan ke default");
    return { ok: true };
  };

  const updateHeroImage: WeddingContextValue["updateHeroImage"] = async (
    uploadBlob,
    previewDataUrl
  ) => {
    if (isLiveSupabase && weddingId && userId) {
      const supabase = createBrowserSupabaseClient();
      const prevUrl = state.heroImageUrl;
      const prevPath = prevUrl?.startsWith("/api/media/") ? prevUrl.replace("/api/media/", "") : null;

      if (!uploadBlob) {
        const { error } = await supabase
          .from("weddings")
          .update({ hero_image_path: null, updated_at: new Date().toISOString() })
          .eq("id", weddingId);
        if (error) return { ok: false, error: "Gagal menghapus foto latar kartu." };
        if (prevPath) {
          await supabase.storage.from("wedding-media").remove([prevPath]);
        }
        setState((prev) => ({ ...prev, heroImageUrl: undefined }));
        showToast("Foto latar kartu dihapus");
        return { ok: true };
      }

      const newPath = `${userId}/hero-${Date.now()}.jpg`;
      const { error: upErr } = await supabase.storage
        .from("wedding-media")
        .upload(newPath, uploadBlob, { contentType: "image/jpeg", upsert: false });
      if (upErr) {
        return { ok: false, error: "Gagal mengunggah foto latar ke penyimpanan privat." };
      }

      const { error: updErr } = await supabase
        .from("weddings")
        .update({ hero_image_path: newPath, updated_at: new Date().toISOString() })
        .eq("id", weddingId);
      if (updErr) {
        await supabase.storage.from("wedding-media").remove([newPath]);
        return {
          ok: false,
          error:
            "Gagal menyimpan path foto latar. Pastikan migrasi SQL 005_hero_bg_image.sql sudah dijalankan.",
        };
      }

      if (prevPath) {
        await supabase.storage.from("wedding-media").remove([prevPath]);
      }

      setState((prev) => ({ ...prev, heroImageUrl: `/api/media/${newPath}` }));
      showToast("Foto latar kartu tersimpan");
      return { ok: true };
    }

    setState((prev) => ({
      ...prev,
      heroImageUrl: uploadBlob ? previewDataUrl : undefined,
    }));
    showToast(uploadBlob ? "Foto latar kartu tersimpan" : "Foto latar kartu dihapus");
    return { ok: true };
  };

  const setActivePlan = async (activePlan: "A" | "B") => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("weddings")
        .update({ active_plan: activePlan, updated_at: new Date().toISOString() })
        .eq("id", weddingId);
      if (error) {
        showToast("Gagal mengubah rencana aktif.");
        return;
      }
    }
    setState((prev) => ({ ...prev, activePlan }));
    showToast(`Plan ${activePlan} aktif`);
  };

  const setBudgetCap = async (budgetCap: number) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("weddings")
        .update({ budget_cap: budgetCap, updated_at: new Date().toISOString() })
        .eq("id", weddingId);
      if (error) {
        showToast("Gagal menyimpan batas anggaran.");
        return;
      }
    }
    setState((prev) => ({ ...prev, budgetCap }));
    showToast("Tersimpan");
  };

  const setSimulatedToday = (simulatedToday: string) => {
    setState((prev) => ({ ...prev, simulatedToday }));
    showToast("Tanggal simulasi diperbarui");
  };

  const toggleTask = async (taskId: string) => {
    if (isOfflineSim) {
      showToast("Perlu koneksi untuk menyimpan perubahan.");
      return;
    }
    const target = state.tasks.find((t) => t.id === taskId);
    if (!target) return;
    const nextCompleted = !target.completed;

    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("tasks")
        .update({
          completed: nextCompleted,
          needs_review: false,
          updated_at: new Date().toISOString(),
        })
        .eq("id", taskId)
        .eq("wedding_id", weddingId);
      if (error) {
        showToast("Gagal menyimpan perubahan tugas.");
        return;
      }
    }

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, completed: nextCompleted, needsReview: false } : t
      ),
    }));
    showToast("Tersimpan");
  };

  const addTask: WeddingContextValue["addTask"] = async (task) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase
        .from("tasks")
        .insert({
          wedding_id: weddingId,
          event_id: task.eventId || null,
          title: task.title,
          category: task.category,
          party: task.party,
          due_date: task.dueDate || null,
          manual_override: true,
          completed: task.completed,
          note: task.note,
          is_template: false,
        })
        .select("*")
        .single();
      if (error || !data) {
        showToast(`Gagal menyimpan tugas: ${error?.message ?? "unknown"}`);
        return;
      }
      setState((prev) => ({
        ...prev,
        tasks: [{ ...task, id: data.id, needsReview: false, isTemplate: false }, ...prev.tasks],
      }));
      showToast("Tersimpan");
      return;
    }

    setState((prev) => ({
      ...prev,
      tasks: [{ ...task, id: `t-${Date.now()}`, needsReview: false, isTemplate: false }, ...prev.tasks],
    }));
    showToast("Tersimpan");
  };

  const deleteTask = async (taskId: string) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("tasks")
        .delete()
        .eq("id", taskId)
        .eq("wedding_id", weddingId);
      if (error) {
        showToast("Gagal menghapus tugas.");
        return;
      }
    }
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) }));
    showToast("Tugas dihapus");
  };

  const generateTemplateTasksForEvent = async (eventId: string) => {
    const ev = state.events.find((e) => e.id === eventId);
    if (!ev) return;
    const existingTitles = new Set(
      state.tasks.filter((t) => t.eventId === eventId).map((t) => t.title.toLowerCase())
    );
    const toAdd = PRD_TASK_TEMPLATES.filter((tpl) => !existingTitles.has(tpl.title.toLowerCase()));
    if (toAdd.length === 0) return;

    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const rows = toAdd.map((tpl) => ({
        wedding_id: weddingId,
        event_id: eventId,
        template_key: tpl.key,
        offset_days: tpl.offsetDays,
        title: tpl.title,
        category: tpl.category,
        party: "Bersama",
        due_date: ev.date ? addDays(ev.date, tpl.offsetDays) : null,
        manual_override: false,
        needs_review: false,
        completed: false,
        note: "Dibuat dari template awal",
        is_template: true,
      }));
      const { error } = await supabase.from("tasks").insert(rows);
      if (error) {
        showToast("Gagal membuat template tugas.");
        return;
      }
      await syncLiveSessionAndPlanner();
      showToast("Template tugas ditambahkan");
      return;
    }

    setState((prev) => {
      const added: TaskItem[] = toAdd.map((tpl) => ({
        id: `t-${eventId}-${tpl.key}-${Date.now()}`,
        title: tpl.title,
        category: tpl.category,
        party: "Bersama",
        eventId,
        offsetDays: tpl.offsetDays,
        dueDate: ev.date ? addDays(ev.date, tpl.offsetDays) : "",
        manualOverride: false,
        needsReview: false,
        completed: false,
        note: "Dibuat dari template awal",
        isTemplate: true,
      }));
      return { ...prev, tasks: [...prev.tasks, ...added] };
    });
    showToast("Template tugas ditambahkan");
  };

  const updateEventDate = async (eventId: string, newDate: string) => {
    const updatedTasks = state.tasks.map((t) => {
      if (t.eventId !== eventId) return t;
      if (t.completed || t.manualOverride || !t.isTemplate || t.offsetDays === null) {
        return t;
      }
      const shiftedDate = newDate ? addDays(newDate, t.offsetDays) : "";
      const isPast = Boolean(shiftedDate && state.simulatedToday && shiftedDate < state.simulatedToday);
      return { ...t, dueDate: shiftedDate, needsReview: isPast };
    });

    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("events")
        .update({ event_date: newDate || null })
        .eq("id", eventId)
        .eq("wedding_id", weddingId);
      if (error) {
        showToast("Gagal memperbarui tanggal acara.");
        return;
      }
      const changed = updatedTasks.filter((t, idx) => t !== state.tasks[idx]);
      for (const ct of changed) {
        await supabase
          .from("tasks")
          .update({ due_date: ct.dueDate || null, needs_review: ct.needsReview })
          .eq("id", ct.id);
      }
    }

    setState((prev) => ({
      ...prev,
      events: prev.events.map((e) => (e.id === eventId ? { ...e, date: newDate } : e)),
      tasks: updatedTasks,
    }));
    showToast("Tanggal acara & jadwal tugas otomatis diperbarui");
  };

  const addEvent = async (ev: Omit<WeddingEvent, "id">) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase
        .from("events")
        .insert({
          wedding_id: weddingId,
          name: ev.name,
          event_date: ev.date || null,
          event_time: ev.time,
          timezone: ev.timezone,
          location: ev.location,
        })
        .select("*")
        .single();
      if (error || !data) {
        showToast("Gagal menambah acara.");
        return;
      }
      setState((prev) => ({
        ...prev,
        events: [...prev.events, { ...ev, id: data.id }],
      }));
      showToast("Tersimpan");
      return;
    }
    setState((prev) => ({ ...prev, events: [...prev.events, { ...ev, id: `ev-${Date.now()}` }] }));
    showToast("Tersimpan");
  };

  const updateEvent = async (ev: WeddingEvent) => {
    const prevEv = state.events.find((item) => item.id === ev.id);
    const dateChanged = prevEv ? prevEv.date !== ev.date : false;

    const updatedTasks = dateChanged
      ? state.tasks.map((t) => {
          if (t.eventId !== ev.id) return t;
          if (t.completed || t.manualOverride || !t.isTemplate || t.offsetDays === null) {
            return t;
          }
          const shiftedDate = ev.date ? addDays(ev.date, t.offsetDays) : "";
          const isPast = Boolean(shiftedDate && state.simulatedToday && shiftedDate < state.simulatedToday);
          return { ...t, dueDate: shiftedDate, needsReview: isPast };
        })
      : state.tasks;

    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("events")
        .update({
          name: ev.name,
          event_date: ev.date || null,
          event_time: ev.time,
          timezone: ev.timezone,
          location: ev.location,
        })
        .eq("id", ev.id)
        .eq("wedding_id", weddingId);
      if (error) {
        showToast("Gagal memperbarui detail acara.");
        return;
      }
      if (dateChanged) {
        const changed = updatedTasks.filter((t, idx) => t !== state.tasks[idx]);
        for (const ct of changed) {
          await supabase
            .from("tasks")
            .update({ due_date: ct.dueDate || null, needs_review: ct.needsReview })
            .eq("id", ct.id);
        }
      }
    }

    setState((prev) => ({
      ...prev,
      events: prev.events.map((item) => (item.id === ev.id ? ev : item)),
      tasks: updatedTasks,
    }));
    showToast("Detail acara tersimpan");
  };

  const deleteEvent = async (eventId: string) => {
    if (state.events.length <= 1) {
      showToast("Minimal harus ada 1 acara.");
      return;
    }
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("events")
        .delete()
        .eq("id", eventId)
        .eq("wedding_id", weddingId);
      if (error) {
        showToast("Gagal menghapus acara.");
        return;
      }
    }
    setState((prev) => {
      const remaining = prev.events.filter((e) => e.id !== eventId);
      const nextPrimary =
        prev.primaryEventId === eventId ? remaining[0]?.id ?? "" : prev.primaryEventId;
      return {
        ...prev,
        events: remaining,
        primaryEventId: nextPrimary,
        tasks: prev.tasks.filter((t) => t.eventId !== eventId),
      };
    });
    showToast("Acara dihapus");
  };

  const dismissAnnouncement = async (id: string) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      await supabase
        .from("announcement_dismissals")
        .upsert({ wedding_id: weddingId, announcement_id: id });
    }
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) => (a.id === id ? { ...a, dismissed: true } : a)),
    }));
  };

  const addDocument = async (doc: Omit<DocumentItem, "id">) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase
        .from("documents")
        .insert({
          wedding_id: weddingId,
          event_id: doc.eventId || null,
          title: doc.title,
          party: doc.party,
          status: doc.status,
          due_date: doc.dueDate || null,
          note: doc.note,
        })
        .select("*")
        .single();
      if (error || !data) {
        showToast(`Gagal menyimpan dokumen: ${error?.message ?? "unknown"}`);
        return;
      }
      setState((prev) => ({ ...prev, documents: [{ ...doc, id: data.id }, ...prev.documents] }));
      showToast("Tersimpan");
      return;
    }
    setState((prev) => ({ ...prev, documents: [{ ...doc, id: `doc-${Date.now()}` }, ...prev.documents] }));
    showToast("Tersimpan");
  };

  const updateDocumentStatus = async (id: string, status: DocumentItem["status"]) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("documents")
        .update({ status })
        .eq("id", id)
        .eq("wedding_id", weddingId);
      if (error) {
        showToast("Gagal memperbarui dokumen.");
        return;
      }
    }
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) => (d.id === id ? { ...d, status } : d)),
    }));
    showToast("Tersimpan");
  };

  const deleteDocument = async (id: string) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      await supabase.from("documents").delete().eq("id", id).eq("wedding_id", weddingId);
    }
    setState((prev) => ({ ...prev, documents: prev.documents.filter((d) => d.id !== id) }));
    showToast("Dokumen dihapus");
  };

  const addRundownItem = async (item: Omit<RundownItem, "id">) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase
        .from("rundown_items")
        .insert({
          wedding_id: weddingId,
          event_id: item.eventId,
          start_time: item.startTime,
          end_time: item.endTime,
          title: item.title,
          location: item.location,
          pic: item.pic,
          note: item.note,
        })
        .select("*")
        .single();
      if (error || !data) {
        showToast(`Gagal menyimpan kegiatan rundown: ${error?.message ?? "unknown"}`);
        return;
      }
      setState((prev) => ({ ...prev, rundown: [...prev.rundown, { ...item, id: data.id }] }));
      showToast("Tersimpan");
      return;
    }
    setState((prev) => ({ ...prev, rundown: [...prev.rundown, { ...item, id: `rd-${Date.now()}` }] }));
    showToast("Tersimpan");
  };

  const deleteRundownItem = async (id: string) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      await supabase.from("rundown_items").delete().eq("id", id).eq("wedding_id", weddingId);
    }
    setState((prev) => ({ ...prev, rundown: prev.rundown.filter((r) => r.id !== id) }));
    showToast("Kegiatan dihapus");
  };

  const addBudgetItem: WeddingContextValue["addBudgetItem"] = async (item) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase
        .from("budget_items")
        .insert({
          wedding_id: weddingId,
          name: item.name,
          category: item.category,
          event_id: item.eventId,
          plan_a: item.planA,
          plan_b: item.planB,
          agreed_amount: item.agreedAmount,
          vendor_id: item.vendorId,
        })
        .select("*")
        .single();
      if (error || !data) {
        const msg = `Gagal menyimpan pos biaya: ${error?.message ?? "unknown"}`;
        showToast(msg);
        return { ok: false, error: msg };
      }
      setState((prev) => ({ ...prev, budgetItems: [...prev.budgetItems, { ...item, id: data.id }] }));
      showToast("Tersimpan");
      return { ok: true };
    }
    setState((prev) => ({ ...prev, budgetItems: [...prev.budgetItems, { ...item, id: `b-${Date.now()}` }] }));
    showToast("Tersimpan");
    return { ok: true };
  };

  const updateBudgetItem: WeddingContextValue["updateBudgetItem"] = async (item) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("budget_items")
        .update({
          name: item.name,
          category: item.category,
          event_id: item.eventId,
          plan_a: item.planA,
          plan_b: item.planB,
          agreed_amount: item.agreedAmount,
          vendor_id: item.vendorId,
        })
        .eq("id", item.id)
        .eq("wedding_id", weddingId);
      if (error) {
        const msg = `Gagal memperbarui pos biaya: ${error.message}`;
        showToast(msg);
        return { ok: false, error: msg };
      }
    }
    setState((prev) => ({
      ...prev,
      budgetItems: prev.budgetItems.map((b) => (b.id === item.id ? item : b)),
    }));
    showToast("Perubahan pos biaya tersimpan");
    return { ok: true };
  };

  const deleteBudgetItem: WeddingContextValue["deleteBudgetItem"] = async (id) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("budget_items")
        .delete()
        .eq("id", id)
        .eq("wedding_id", weddingId);
      if (error) {
        const msg = `Gagal menghapus pos biaya: ${error.message}`;
        showToast(msg);
        return { ok: false, error: msg };
      }
      await syncLiveSessionAndPlanner();
      showToast("Pos biaya dihapus");
      return { ok: true };
    }

    const removedPaymentIds = new Set(
      state.payments.filter((p) => p.budgetItemId === id).map((p) => p.id)
    );
    setState((prev) => ({
      ...prev,
      budgetItems: prev.budgetItems.filter((b) => b.id !== id),
      installments: prev.installments.filter((i) => i.budgetItemId !== id),
      payments: prev.payments.filter((p) => p.budgetItemId !== id),
      savingsEntries: prev.savingsEntries.filter(
        (s) => !s.paymentId || !removedPaymentIds.has(s.paymentId)
      ),
      vendors: prev.vendors.map((v) =>
        v.budgetItemId === id ? { ...v, budgetItemId: null } : v
      ),
      gifts: prev.gifts.map((g) =>
        g.budgetItemId === id
          ? {
              ...g,
              budgetItemId: null,
              linkedPaymentId:
                g.linkedPaymentId && removedPaymentIds.has(g.linkedPaymentId)
                  ? null
                  : g.linkedPaymentId,
            }
          : g
      ),
    }));
    showToast("Pos biaya dihapus");
    return { ok: true };
  };

  const recordPayment: WeddingContextValue["recordPayment"] = async (payload) => {
    if (payload.amount <= 0) {
      return { ok: false, error: "Nominal pembayaran harus lebih dari nol." };
    }

    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase.rpc("record_payment_atomic", {
        p_wedding_id: weddingId,
        p_budget_item_id: payload.budgetItemId,
        p_vendor_id: payload.vendorId,
        p_installment_id: payload.installmentId,
        p_title: payload.title,
        p_amount: payload.amount,
        p_paid_at: payload.paidAt,
        p_source: payload.source,
        p_idempotency_key: payload.idempotencyKey,
      });
      if (error || !data?.ok) {
        return { ok: false, error: data?.error || "Gagal mencatat pembayaran." };
      }
      await syncLiveSessionAndPlanner();
      showToast("Tersimpan");
      return { ok: true };
    }

    if (state.payments.some((p) => p.idempotencyKey === payload.idempotencyKey)) {
      return { ok: false, error: "Transaksi yang sama sudah tercatat." };
    }
    const budgetItem = state.budgetItems.find((b) => b.id === payload.budgetItemId);
    if (budgetItem && budgetItem.agreedAmount !== null) {
      const alreadyPaid = state.payments
        .filter((p) => p.budgetItemId === budgetItem.id)
        .reduce((s, p) => s + p.amount, 0);
      if (alreadyPaid + payload.amount > budgetItem.agreedAmount) {
        return { ok: false, error: "Nominal melebihi sisa kewajiban kontrak." };
      }
    }

    const newPayId = `pay-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      payments: [{ id: newPayId, ...payload }, ...prev.payments],
      installments: prev.installments.map((inst) =>
        inst.id === payload.installmentId
          ? { ...inst, paidAmount: Math.min(inst.amount, inst.paidAmount + payload.amount) }
          : inst
      ),
      savingsEntries:
        payload.source === "savings"
          ? [
              ...prev.savingsEntries,
              {
                id: `sav-${Date.now()}`,
                type: "withdrawal",
                amount: payload.amount,
                date: payload.paidAt,
                note: `Pembayaran tertaut: ${payload.title}`,
                paymentId: newPayId,
              },
            ]
          : prev.savingsEntries,
    }));
    showToast("Tersimpan");
    return { ok: true };
  };

  const addSavingsEntry = async (entry: Omit<SavingsEntry, "id" | "paymentId">) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase
        .from("savings_entries")
        .insert({
          wedding_id: weddingId,
          type: entry.type,
          amount: entry.amount,
          date: entry.date,
          note: entry.note,
        })
        .select("*")
        .single();
      if (error || !data) {
        showToast("Gagal menyimpan mutasi tabungan.");
        return;
      }
      setState((prev) => ({
        ...prev,
        savingsEntries: [...prev.savingsEntries, { ...entry, id: data.id, paymentId: null }],
      }));
      showToast("Tersimpan");
      return;
    }
    setState((prev) => ({
      ...prev,
      savingsEntries: [...prev.savingsEntries, { ...entry, id: `sav-${Date.now()}`, paymentId: null }],
    }));
    showToast("Tersimpan");
  };

  const updateSavingsGoal = async (savingsTarget: number, savingsTargetDate: string) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("weddings")
        .update({
          savings_target: savingsTarget,
          savings_target_date: savingsTargetDate || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", weddingId);
      if (error) {
        showToast("Gagal menyimpan target tabungan.");
        return;
      }
    }
    setState((prev) => ({ ...prev, savingsTarget, savingsTargetDate }));
    showToast("Tersimpan");
  };

  const addVendor = async (vendor: Omit<VendorItem, "id" | "archived">) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase
        .from("vendors")
        .insert({
          wedding_id: weddingId,
          name: vendor.name,
          category: vendor.category,
          phone: vendor.phone,
          link: vendor.link,
          event_id: vendor.eventId,
          status: vendor.status,
          quoted_amount: vendor.quotedAmount,
          deal_amount: vendor.dealAmount,
          pros: vendor.pros,
          cons: vendor.cons,
          note: vendor.note,
        })
        .select("*")
        .single();
      if (error || !data) {
        showToast(`Gagal menyimpan vendor: ${error?.message ?? "unknown"}`);
        return;
      }
      setState((prev) => ({
        ...prev,
        vendors: [{ ...vendor, id: data.id, archived: false }, ...prev.vendors],
      }));
      showToast("Tersimpan");
      return;
    }
    setState((prev) => ({
      ...prev,
      vendors: [{ ...vendor, id: `v-${Date.now()}`, archived: false }, ...prev.vendors],
    }));
    showToast("Tersimpan");
  };

  const updateVendor = async (vendor: VendorItem) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase
        .from("vendors")
        .update({
          name: vendor.name,
          category: vendor.category,
          phone: vendor.phone,
          link: vendor.link,
          status: vendor.status,
          quoted_amount: vendor.quotedAmount,
          deal_amount: vendor.dealAmount,
          pros: vendor.pros,
          cons: vendor.cons,
          archived: vendor.archived,
          note: vendor.note,
        })
        .eq("id", vendor.id)
        .eq("wedding_id", weddingId);
      if (error) {
        showToast(`Gagal memperbarui vendor: ${error.message}`);
        return;
      }
    }
    setState((prev) => ({
      ...prev,
      vendors: prev.vendors.map((v) => (v.id === vendor.id ? vendor : v)),
    }));
    showToast("Tersimpan");
  };

  const archiveOrDeleteVendor = async (vendorId: string) => {
    const hasPayments = state.payments.some((p) => p.vendorId === vendorId);
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      if (hasPayments) {
        await supabase
          .from("vendors")
          .update({ archived: true })
          .eq("id", vendorId)
          .eq("wedding_id", weddingId);
      } else {
        await supabase.from("vendors").delete().eq("id", vendorId).eq("wedding_id", weddingId);
      }
    }
    setState((prev) => ({
      ...prev,
      vendors: hasPayments
        ? prev.vendors.map((v) => (v.id === vendorId ? { ...v, archived: true } : v))
        : prev.vendors.filter((v) => v.id !== vendorId),
    }));
    showToast(hasPayments ? "Vendor diarsipkan (histori transaksi tetap terjaga)" : "Vendor dihapus");
  };

  const addGuest = async (guest: Omit<GuestItem, "id">) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { data: gRow, error } = await supabase
        .from("guests")
        .insert({
          wedding_id: weddingId,
          name: guest.name,
          group_name: guest.group,
          phone: guest.phone,
          note: guest.note,
        })
        .select("*")
        .single();
      if (error || !gRow) {
        showToast("Gagal menyimpan tamu.");
        return;
      }
      if (guest.events.length > 0) {
        await supabase.from("guest_events").insert(
          guest.events.map((ev) => ({
            wedding_id: weddingId,
            guest_id: gRow.id,
            event_id: ev.eventId,
            pax: ev.pax,
          }))
        );
      }
      setState((prev) => ({ ...prev, guests: [{ ...guest, id: gRow.id }, ...prev.guests] }));
      showToast("Tersimpan");
      return;
    }
    setState((prev) => ({ ...prev, guests: [{ ...guest, id: `g-${Date.now()}` }, ...prev.guests] }));
    showToast("Tersimpan");
  };

  const bulkImportGuests = async (rows: Omit<GuestItem, "id">[]) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      for (const row of rows) {
        const { data: gRow } = await supabase
          .from("guests")
          .insert({
            wedding_id: weddingId,
            name: row.name,
            group_name: row.group,
            phone: row.phone,
            note: row.note,
          })
          .select("id")
          .single();
        if (gRow && row.events.length > 0) {
          await supabase.from("guest_events").insert(
            row.events.map((ev) => ({
              wedding_id: weddingId,
              guest_id: gRow.id,
              event_id: ev.eventId,
              pax: ev.pax,
            }))
          );
        }
      }
      await syncLiveSessionAndPlanner();
      showToast(`${rows.length} baris tamu berhasil diimpor`);
      return;
    }

    const newGuests = rows.map((r, i) => ({ ...r, id: `g-imp-${Date.now()}-${i}` }));
    setState((prev) => ({ ...prev, guests: [...newGuests, ...prev.guests] }));
    showToast(`${newGuests.length} baris tamu berhasil diimpor`);
  };

  const deleteGuest = async (guestId: string) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      await supabase.from("guests").delete().eq("id", guestId).eq("wedding_id", weddingId);
    }
    setState((prev) => ({ ...prev, guests: prev.guests.filter((g) => g.id !== guestId) }));
    showToast("Tamu dihapus");
  };

  const updateWaTemplate = async (waTemplate: string) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      await supabase.from("weddings").update({ wa_template: waTemplate }).eq("id", weddingId);
    }
    setState((prev) => ({ ...prev, waTemplate }));
    showToast("Tersimpan");
  };

  const addGift = async (gift: Omit<GiftItem, "id">) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase
        .from("gifts")
        .insert({
          wedding_id: weddingId,
          name: gift.name,
          party: gift.party,
          quantity: gift.quantity,
          unit_price: gift.unitPrice,
          actual_amount: gift.actualAmount,
          purchased: gift.purchased,
          link: gift.link,
        })
        .select("*")
        .single();
      if (error || !data) {
        showToast("Gagal menyimpan seserahan.");
        return;
      }
      setState((prev) => ({ ...prev, gifts: [{ ...gift, id: data.id }, ...prev.gifts] }));
      showToast("Tersimpan");
      return;
    }
    setState((prev) => ({ ...prev, gifts: [{ ...gift, id: `gift-${Date.now()}` }, ...prev.gifts] }));
    showToast("Tersimpan");
  };

  const toggleGiftPurchased = async (giftId: string) => {
    const target = state.gifts.find((g) => g.id === giftId);
    if (!target) return;
    const nextPurchased = !target.purchased;
    const nextActual = nextPurchased
      ? target.actualAmount ?? target.quantity * target.unitPrice
      : target.actualAmount;

    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      await supabase
        .from("gifts")
        .update({ purchased: nextPurchased, actual_amount: nextActual })
        .eq("id", giftId)
        .eq("wedding_id", weddingId);
    }
    setState((prev) => ({
      ...prev,
      gifts: prev.gifts.map((g) =>
        g.id === giftId ? { ...g, purchased: nextPurchased, actualAmount: nextActual } : g
      ),
    }));
    showToast("Tersimpan");
  };

  const deleteGift = async (giftId: string) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      await supabase.from("gifts").delete().eq("id", giftId).eq("wedding_id", weddingId);
    }
    setState((prev) => ({ ...prev, gifts: prev.gifts.filter((g) => g.id !== giftId) }));
    showToast("Item seserahan dihapus");
  };

  const saveNote: WeddingContextValue["saveNote"] = async ({
    id,
    title,
    content,
    eventId,
    expectedVersion,
  }) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase.rpc("save_note_optimistic", {
        p_wedding_id: weddingId,
        p_note_id: id ?? null,
        p_title: title,
        p_content: content,
        p_event_id: eventId || null,
        p_expected_version: expectedVersion ?? 1,
      });
      if (error || !data?.ok) {
        if (data?.code === "VERSION_CONFLICT") {
          await syncLiveSessionAndPlanner();
          return { ok: false, conflict: true };
        }
        showToast("Gagal menyimpan catatan.");
        return { ok: false };
      }
      await syncLiveSessionAndPlanner();
      showToast("Tersimpan");
      return { ok: true };
    }

    if (id) {
      const current = state.notes.find((n) => n.id === id);
      if (current && expectedVersion !== undefined && current.version !== expectedVersion) {
        return { ok: false, conflict: true };
      }
      setState((prev) => ({
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === id
            ? {
                ...n,
                title,
                content,
                eventId,
                updatedAt: new Date().toISOString().slice(0, 19),
                version: n.version + 1,
              }
            : n
        ),
      }));
      showToast("Tersimpan");
      return { ok: true };
    }

    const created: NoteItem = {
      id: `note-${Date.now()}`,
      title,
      content,
      eventId,
      updatedAt: new Date().toISOString().slice(0, 19),
      version: 1,
    };
    setState((prev) => ({ ...prev, notes: [created, ...prev.notes] }));
    showToast("Tersimpan");
    return { ok: true };
  };

  const deleteNote = async (id: string) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      await supabase.from("notes").delete().eq("id", id).eq("wedding_id", weddingId);
    }
    setState((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));
    showToast("Catatan dihapus");
  };

  const simulateRemoteNoteEdit = (noteId: string) => {
    if (!demoAllowed) return;
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === noteId
          ? {
              ...n,
              content: `${n.content}\n[Pembaruan dari perangkat pasangan: disepakati jam foto keluarga 10.15]`,
              version: n.version + 1,
              updatedAt: new Date().toISOString().slice(0, 19),
            }
          : n
      ),
    }));
    showToast("Simulasi: pasangan baru saja menyunting catatan di perangkat lain");
  };

  const addInspiration: WeddingContextValue["addInspiration"] = async (item) => {
    const currentImageCount = state.inspirations.filter((i) => i.kind === "image").length;
    if (item.kind === "image" && currentImageCount >= 30) {
      return {
        ok: false,
        error: "Kuota penuh (maksimal 30 gambar). Hapus gambar lama atau simpan sebagai tautan.",
      };
    }

    if (isLiveSupabase && weddingId && userId) {
      const supabase = createBrowserSupabaseClient();
      let objectPath: string | null = null;

      if (item.kind === "image" && item.uploadBlob) {
        objectPath = `${userId}/moodboard-${Date.now()}.jpg`;
        const { error: upErr } = await supabase.storage
          .from("wedding-media")
          .upload(objectPath, item.uploadBlob, { contentType: "image/jpeg", upsert: false });
        if (upErr) {
          return { ok: false, error: "Gagal mengunggah gambar ke penyimpanan privat." };
        }
      }

      const { data, error } = await supabase
        .from("inspirations")
        .insert({
          wedding_id: weddingId,
          kind: item.kind,
          title: item.title,
          category: item.category,
          object_path: objectPath,
          external_url: item.externalUrl ?? null,
          size_kb: item.sizeKb ?? null,
          note: item.note,
        })
        .select("*")
        .single();

      if (error || !data) {
        return { ok: false, error: "Gagal menyimpan inspirasi." };
      }

      setState((prev) => ({
        ...prev,
        inspirations: [
          {
            id: data.id,
            kind: item.kind,
            title: item.title,
            category: item.category,
            imageUrl: objectPath ? `/api/media/${objectPath}` : undefined,
            externalUrl: item.externalUrl,
            sizeKb: item.sizeKb,
            note: item.note,
          },
          ...prev.inspirations,
        ],
      }));
      showToast("Tersimpan");
      return { ok: true };
    }

    setState((prev) => ({
      ...prev,
      inspirations: [{ ...item, id: `ins-${Date.now()}` }, ...prev.inspirations],
    }));
    showToast("Tersimpan");
    return { ok: true };
  };

  const deleteInspiration = async (id: string) => {
    const target = state.inspirations.find((i) => i.id === id);
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      if (target?.imageUrl?.startsWith("/api/media/")) {
        const objectPath = target.imageUrl.replace("/api/media/", "");
        await supabase.storage.from("wedding-media").remove([objectPath]);
      }
      await supabase.from("inspirations").delete().eq("id", id).eq("wedding_id", weddingId);
    }
    setState((prev) => ({
      ...prev,
      inspirations: prev.inspirations.filter((i) => i.id !== id),
    }));
    showToast("Inspirasi dihapus");
  };

  const addCommitteeMember: WeddingContextValue["addCommitteeMember"] = async (member) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase
        .from("committee_members")
        .insert({
          wedding_id: weddingId,
          name: member.name,
          role: member.role,
          event_id: member.eventId,
          phone: member.phone,
          note: member.note,
        })
        .select("*")
        .single();
      if (error || !data) {
        showToast("Gagal menyimpan anggota panitia.");
        return;
      }
      setState((prev) => ({
        ...prev,
        committee: [...prev.committee, { ...member, id: data.id }],
      }));
      showToast("Tersimpan");
      return;
    }
    setState((prev) => ({
      ...prev,
      committee: [...prev.committee, { ...member, id: `com-${Date.now()}` }],
    }));
    showToast("Tersimpan");
  };

  const deleteCommitteeMember = async (id: string) => {
    if (isLiveSupabase && weddingId) {
      const supabase = createBrowserSupabaseClient();
      await supabase.from("committee_members").delete().eq("id", id).eq("wedding_id", weddingId);
    }
    setState((prev) => ({
      ...prev,
      committee: prev.committee.filter((c) => c.id !== id),
    }));
    showToast("Anggota panitia dihapus");
  };

  const toggleLicenseSuspend = (suspend: boolean) => {
    if (!demoAllowed) return;
    setState((prev) => ({ ...prev, licenseStatus: suspend ? "suspended" : "active" }));
    if (suspend) setAuthMode("suspended");
    showToast(suspend ? "Simulasi Admin: Lisensi ditangguhkan" : "Simulasi Admin: Lisensi dipulihkan");
  };

  const publishAdminAnnouncement = (title: string, body: string) => {
    if (!demoAllowed) return;
    setState((prev) => ({
      ...prev,
      announcements: [
        { id: `ann-${Date.now()}`, title, body, publishedAt: prev.simulatedToday, dismissed: false },
        ...prev.announcements,
      ],
    }));
    showToast("Pengumuman teks diterbitkan");
  };

  return (
    <WeddingContext.Provider
      value={{
        state,
        isLiveSupabase,
        demoModeAllowed: demoAllowed,
        weddingId,
        userId,
        pendingDeviceSessions,
        authMode,
        setAuthMode,
        activeTab,
        setActiveTab,
        subView,
        setSubView,
        persiapanTab,
        setPersiapanTab,
        keuanganTab,
        setKeuanganTab,
        selectedEventFilter,
        setSelectedEventFilter,
        toastMessage,
        showToast,
        showGuideModal,
        setShowGuideModal,
        isOfflineSim,
        setIsOfflineSim,
        navigateToPersiapan,
        navigateToKeuangan,
        navigateToLainnyaSub,
        loginWithSupabase,
        loginDemo,
        simulateThirdDeviceLogin,
        replaceDeviceSession,
        claimCode,
        completeOnboarding,
        logout,
        resetDemoData,
        refreshFromServer,
        setTheme,
        updateHeroCustomization,
        updateWeddingProfile,
        updateProfilePhoto,
        updateHeroImage,
        setActivePlan,
        setBudgetCap,
        setSimulatedToday,
        toggleTask,
        addTask,
        deleteTask,
        generateTemplateTasksForEvent,
        updateEventDate,
        addEvent,
        updateEvent,
        deleteEvent,
        dismissAnnouncement,
        addDocument,
        updateDocumentStatus,
        deleteDocument,
        addRundownItem,
        deleteRundownItem,
        addBudgetItem,
        updateBudgetItem,
        deleteBudgetItem,
        recordPayment,
        addSavingsEntry,
        updateSavingsGoal,
        addVendor,
        updateVendor,
        archiveOrDeleteVendor,
        addGuest,
        bulkImportGuests,
        deleteGuest,
        updateWaTemplate,
        addGift,
        toggleGiftPurchased,
        deleteGift,
        saveNote,
        deleteNote,
        simulateRemoteNoteEdit,
        addInspiration,
        deleteInspiration,
        addCommitteeMember,
        deleteCommitteeMember,
        toggleLicenseSuspend,
        publishAdminAnnouncement,
      }}
    >
      {children}
    </WeddingContext.Provider>
  );
}

export function useWedding() {
  const ctx = useContext(WeddingContext);
  if (!ctx) throw new Error("useWedding must be used inside WeddingProvider");
  return ctx;
}

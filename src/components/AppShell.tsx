"use client";

import React from "react";
import {
  CalendarCheck2,
  Home,
  MoreHorizontal,
  Users,
  Wallet,
  WifiOff,
  RotateCcw,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { ActiveTab } from "@/lib/types";
import { BrandLogo } from "./BrandLogo";
import { PlannerGuideModal } from "./PlannerGuideModal";
import { useWedding } from "./WeddingContext";

const NAV_ITEMS: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "beranda", label: "Beranda", icon: Home },
  { id: "persiapan", label: "Persiapan", icon: CalendarCheck2 },
  { id: "keuangan", label: "Keuangan", icon: Wallet },
  { id: "tamu", label: "Tamu", icon: Users },
  { id: "lainnya", label: "Lainnya", icon: MoreHorizontal },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    state,
    isLiveSupabase,
    demoModeAllowed,
    activeTab,
    setActiveTab,
    toastMessage,
    isOfflineSim,
    setIsOfflineSim,
    logout,
    resetDemoData,
    navigateToLainnyaSub,
  } = useWedding();

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar (>= 1024px) */}
      <aside
        aria-label="Navigasi utama desktop"
        className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-6 justify-between z-30"
      >
        <div>
          <div className="px-3 mb-6">
            <BrandLogo variant="sidebar" />
            <p className="text-xs text-[var(--text-secondary)] mt-2 truncate">
              {state.coupleName}
              {demoModeAllowed && !isLiveSupabase ? " · Mode Demo" : ""}
            </p>
          </div>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-colors touch-target ${
                    isActive
                      ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-[var(--border-subtle)]">
          {demoModeAllowed && !isLiveSupabase && (
            <>
              <button
                type="button"
                onClick={() => navigateToLainnyaSub("admin-sim")}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] touch-target"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Simulasi Panel Admin</span>
              </button>
              <button
                type="button"
                onClick={() => setIsOfflineSim(!isOfflineSim)}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] touch-target"
              >
                <WifiOff className="w-4 h-4 shrink-0" />
                <span>{isOfflineSim ? "Matikan Simulasi Offline" : "Uji Mode Offline"}</span>
              </button>
              <button
                type="button"
                onClick={resetDemoData}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] touch-target"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Reset Data Demo</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => logout()}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)] touch-target"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10">
        {isOfflineSim && (
          <div
            role="status"
            className="bg-[var(--status-warning-bg)] text-[var(--status-warning)] px-5 py-2.5 text-xs font-medium flex items-center justify-between gap-2 border-b border-[var(--border-subtle)]"
          >
            <span className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              Kamu sedang offline. Membaca tampilan terakhir, tetapi penyimpanan membutuhkan koneksi internet.
            </span>
            <button
              type="button"
              onClick={() => setIsOfflineSim(false)}
              className="underline shrink-0 px-2 py-1"
            >
              Pulihkan
            </button>
          </div>
        )}

        <div className="mx-auto w-full max-w-[430px] lg:max-w-[1040px] px-5 py-5 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation (< 1024px) - tepat 5 menu sesuai PRD */}
      <nav
        aria-label="Navigasi utama ponsel"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 liquid-glass border-t border-[var(--border-subtle)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto max-w-[430px] grid grid-cols-5 h-16 px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors touch-target ${
                  isActive ? "text-[var(--accent-primary)] font-semibold" : "text-[var(--text-secondary)]"
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? "stroke-[2.4]" : "stroke-[1.75]"}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-[var(--text-primary)] text-[var(--bg-canvas)] text-xs font-medium shadow-lg max-w-[90vw] text-center"
        >
          {toastMessage}
        </div>
      )}

      {/* Modal Panduan Penggunaan (Pertama Kali & Kapan Saja) */}
      <PlannerGuideModal />
    </div>
  );
}

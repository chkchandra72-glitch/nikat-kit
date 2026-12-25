"use client";

import React from "react";

export function BrandLogo({
  variant = "header",
  className = "",
}: {
  variant?: "header" | "full" | "sidebar";
  className?: string;
}) {
  if (variant === "full") {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-2xl bg-white/95 p-2 shadow-sm border border-[#E6E1D8] ${className}`}
      >
        <img
          src="/images/nikahkit-logo.png"
          alt="NikahKit Wedding Planner"
          className="w-20 h-20 sm:w-24 sm:h-24 object-contain"
        />
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white border border-[var(--border-subtle)] overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
        <img
          src="/images/nikahkit-logo.png"
          alt="Logo NikahKit"
          className="w-full h-full object-cover origin-[50%_20%] scale-[1.85]"
        />
      </span>
      <div className="leading-none whitespace-nowrap">
        <span className="block text-[15px] sm:text-base font-semibold tracking-[0.16em] text-[var(--text-primary)]">
          NIKAHKIT
        </span>
        <span className="block text-[9px] sm:text-[10px] tracking-[0.15em] text-[var(--text-secondary)] mt-0.5">
          WEDDING PLANNER
        </span>
      </div>
    </div>
  );
}

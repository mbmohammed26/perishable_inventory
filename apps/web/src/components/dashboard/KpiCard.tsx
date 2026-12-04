"use client";

import React from "react";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

interface KpiCardProps {
  label: string;
  value: string;
  helperText: string;
  badgeText: string;
  badgeTone: "emerald" | "amber" | "rose" | "violet";
  progressPercent: number;
  ringColor: string;
  variant?: "hero" | "light";
  direction?: "up" | "down";
}

export function KpiCard({
  label,
  value,
  helperText,
  badgeText,
  badgeTone,
  progressPercent,
  ringColor,
  variant = "light",
  direction = "up",
}: KpiCardProps) {
  const isHero = variant === "hero";
  const clamped = Math.max(0, Math.min(100, Math.round(progressPercent)));
  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const badgeColors = {
    emerald: isHero
      ? "bg-emerald-500/15 text-emerald-300"
      : "bg-emerald-50 text-emerald-700",
    amber: isHero
      ? "bg-amber-500/15 text-amber-300"
      : "bg-amber-50 text-amber-700",
    rose: isHero
      ? "bg-rose-500/15 text-rose-300"
      : "bg-rose-50 text-rose-700",
    violet: isHero
      ? "bg-[#7C3AED]/25 text-violet-300"
      : "bg-violet-50 text-[#7C3AED]",
  }[badgeTone];

  return (
    <div
      className={`rounded-2xl p-5 flex items-center justify-between gap-4 transition-all ${
        isHero
          ? "bg-[#13131A] text-white shadow-lg shadow-black/15 border border-white/[0.06]"
          : "bg-white text-[#111827] border border-[#ECEEF2] shadow-[0_1px_3px_rgba(16,24,40,0.04)] hover:border-[#DCDFE6]"
      }`}
    >
      <div className="min-w-0">
        <p
          className={`text-xs font-medium ${
            isHero ? "text-[#A1A1AA]" : "text-[#6B7280]"
          }`}
        >
          {label}
        </p>
        <p className="text-2xl sm:text-[28px] font-extrabold tracking-tight tabular-nums mt-1.5 leading-none">
          {value}
        </p>

        <div className="flex items-center gap-2 mt-3 flex-wrap">
          <span
            className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${badgeColors}`}
          >
            {direction === "up" ? (
              <ArrowUpRight className="w-3 h-3" />
            ) : (
              <ArrowDownRight className="w-3 h-3" />
            )}
            {badgeText}
          </span>
          <span
            className={`text-[11px] truncate ${
              isHero ? "text-[#71717A]" : "text-[#9CA3AF]"
            }`}
          >
            {helperText}
          </span>
        </div>
      </div>

      {/* Circular Radial Progress Ring (matching reference design) */}
      <div className="relative h-12 w-12 shrink-0 flex items-center justify-center">
        <svg className="h-12 w-12 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
          <circle
            cx="24"
            cy="24"
            r={radius}
            fill="none"
            stroke={isHero ? "rgba(255,255,255,0.1)" : "#F1F2F6"}
            strokeWidth="4"
          />
          <circle
            cx="24"
            cy="24"
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span
          className={`absolute text-[10px] font-bold tabular-nums ${
            isHero ? "text-white" : "text-[#374151]"
          }`}
        >
          {clamped}%
        </span>
      </div>
    </div>
  );
}

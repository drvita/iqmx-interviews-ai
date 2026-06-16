"use client";

import React from "react";
import { useTranslation } from "@/context/LanguageContext";

interface ProfileSummaryCardProps {
  fullName: string;
  email: string;
  roleName: string;
  gradientFrom?: string; // e.g., "from-violet-500"
  gradientTo?: string;   // e.g., "to-indigo-500"
  badgeBg?: string;      // e.g., "bg-violet-500/10"
  badgeBorder?: string;  // e.g., "border-violet-500/20"
  badgeText?: string;    // e.g., "text-violet-400"
}

export default function ProfileSummaryCard({
  fullName,
  email,
  roleName,
  gradientFrom = "from-violet-500",
  gradientTo = "to-indigo-500",
  badgeBg = "bg-violet-500/10",
  badgeBorder = "border-violet-500/20",
  badgeText = "text-violet-400",
}: ProfileSummaryCardProps) {
  const { t } = useTranslation();

  const getInitials = (name: string) => {
    if (!name) return "";
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  return (
    <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 sm:p-8 space-y-6 backdrop-blur-md relative overflow-hidden w-full">
      {/* Dynamic line gradient */}
      <div className={`absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r ${gradientFrom}/20 ${gradientTo}/20`} />

      <div className="space-y-4">
        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
          {t("Account Information")}
        </h3>
        <div className="my-2 border-t border-zinc-850" />
      </div>

      <div className="space-y-5 text-xs">
        {/* Avatar & Name Panel (Flex-row on tablet, flex-col on small mobile) */}
        <div className="flex flex-col items-center sm:flex-row sm:items-center sm:gap-4 text-center sm:text-left py-2 border-b border-zinc-800/40 pb-4">
          <div className={`w-16 h-16 rounded-full bg-gradient-to-tr ${gradientFrom} ${gradientTo} flex items-center justify-center font-extrabold text-white text-xl shadow-lg shadow-indigo-500/10 border border-white/10 shrink-0`}>
            {getInitials(fullName)}
          </div>
          <div className="mt-3 sm:mt-0 space-y-1 min-w-0">
            <h4 className="font-bold text-white text-sm tracking-tight truncate max-w-full">{fullName}</h4>
            <span className={`inline-flex px-2 py-0.5 rounded-full ${badgeBg} border ${badgeBorder} ${badgeText} text-[9px] font-bold uppercase tracking-wider`}>
              {t(roleName)}
            </span>
          </div>
        </div>

        {/* Detailed Fields - Responsive Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-4 pt-1">
          <div className="space-y-0.5 min-w-0">
            <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">
              {t("Full Name")}
            </label>
            <p className="font-semibold text-zinc-300 text-xs truncate">{fullName}</p>
          </div>

          <div className="space-y-0.5 min-w-0">
            <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">
              {t("Email Address")}
            </label>
            <p className="font-semibold text-zinc-300 text-xs break-all truncate">{email}</p>
          </div>

          <div className="space-y-0.5 sm:col-span-2 md:col-span-1">
            <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">
              {t("Account Status")}
            </label>
            <div className="flex items-center justify-center sm:justify-start gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-semibold text-zinc-300 text-xs">{t("Active")}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

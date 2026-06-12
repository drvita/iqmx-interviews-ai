import React from "react";
import Link from "next/link";
import { getTranslator } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminProfilePlaceholderPage() {
  const { t } = await getTranslator();

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4">
      {/* Decorative Glowing Backdrop */}
      <div className="absolute w-72 h-72 rounded-full bg-violet-500/10 blur-3xl -z-10 animate-pulse" />

      {/* Main Container Card */}
      <div className="admin-panel max-w-md w-full bg-zinc-900/60 backdrop-blur-md border border-zinc-800 p-8 rounded-2xl shadow-2xl relative overflow-hidden">
        {/* Animated Accent Top Border */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-500 animate-gradient-x" />

        {/* Construction Icon Indicator */}
        <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-zinc-800/80 border border-zinc-700/50 flex items-center justify-center text-3xl shadow-inner relative group">
          <span className="inline-block animate-spin [animation-duration:8s] group-hover:scale-110 transition-transform">
            🛠️
          </span>
          <span className="absolute -top-1 -right-1 text-xs animate-bounce">
            🏗️
          </span>
        </div>

        {/* Typography Content */}
        <div className="space-y-3 mb-8">
          <h2 className="text-xl font-extrabold text-white tracking-tight">
            {t("Profile Settings")}
          </h2>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-[10px] font-bold text-amber-450 uppercase tracking-wider">
            {t("⚠️ Under Construction")}
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed pt-2">
            {t("This section is under development. Soon, administrators and recruiters will be able to update their profile data and preferences here.")}
          </p>
        </div>

        {/* Actions */}
        <div className="pt-4 border-t border-zinc-850">
          <Link
            href="/admin"
            className="admin-btn-primary w-full h-11 flex items-center justify-center gap-2 text-xs font-bold rounded-xl shadow-lg shadow-indigo-600/10 transition-all hover:scale-[1.01]"
          >
            {t("← Back to Overview")}
          </Link>
        </div>
      </div>
    </div>
  );
}

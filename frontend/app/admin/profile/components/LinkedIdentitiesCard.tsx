"use client";

import React, { useState } from "react";
import { useTranslation } from "@/context/LanguageContext";

export interface IdentityItem {
  id: number;
  provider: string;
  provider_user_id: string;
  created_at: string;
}

interface LinkedIdentitiesCardProps {
  initialIdentities: IdentityItem[];
  onDelete: (identityId: number) => Promise<{ success: boolean; error?: string }>;
}

const PROVIDER_LABELS: Record<string, { label: string; icon: string; color: string }> = {
  telegram: { label: "Telegram", icon: "✈️", color: "sky" },
  whatsapp: { label: "WhatsApp", icon: "💬", color: "emerald" },
};

function getProvider(provider: string) {
  return PROVIDER_LABELS[provider] ?? { label: provider, icon: "🔗", color: "zinc" };
}

function formatDate(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export default function LinkedIdentitiesCard({
  initialIdentities,
  onDelete,
}: LinkedIdentitiesCardProps) {
  const { t } = useTranslation();
  const [identities, setIdentities] = useState<IdentityItem[]>(initialIdentities);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async (id: number) => {
    if (!confirm(t("Are you sure you want to remove this linked account?"))) return;

    setDeletingId(id);
    setError(null);
    const result = await onDelete(id);
    setDeletingId(null);

    if (result.success) {
      setIdentities((prev) => prev.filter((i) => i.id !== id));
    } else {
      setError(result.error ?? t("Failed to remove linked account."));
    }
  };

  return (
    <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl shadow-xl overflow-hidden relative backdrop-blur-md">
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-violet-500/20 to-indigo-500/20" />

      <div className="p-6 sm:p-8 space-y-5">
        {/* Header */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-violet-500/10 text-violet-400 flex items-center justify-center text-2xl shadow-inner border border-violet-500/20">
            🔗
          </div>
          <div>
            <h3 className="text-md font-bold text-white tracking-tight">
              {t("Linked Accounts")}
            </h3>
            <p className="text-[11px] text-zinc-400">
              {t("Manage your external platform integrations.")}
            </p>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="p-3 text-xs bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl flex gap-2">
            <span>⚠️</span>
            <p className="font-medium">{error}</p>
          </div>
        )}

        {/* Identity List */}
        {identities.length === 0 ? (
          <div className="text-center py-8 border border-dashed border-zinc-800 rounded-xl space-y-1.5">
            <p className="text-2xl">🔌</p>
            <p className="text-xs font-bold text-zinc-500">
              {t("No linked accounts found")}
            </p>
            <p className="text-[10px] text-zinc-600">
              {t("Linked platforms will appear here.")}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {identities.map((identity) => {
              const prov = getProvider(identity.provider);
              return (
                <div
                  key={identity.id}
                  className="flex items-center justify-between gap-4 p-4 bg-zinc-950/50 border border-zinc-800/80 rounded-xl"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 shrink-0 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-base">
                      {prov.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white">{prov.label}</p>
                      <p className="text-[10px] text-zinc-500 font-mono truncate max-w-[180px]">
                        ID: {identity.provider_user_id}
                      </p>
                      <p className="text-[10px] text-zinc-600 mt-0.5">
                        {t("Linked on")} {formatDate(identity.created_at)}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDelete(identity.id)}
                    disabled={deletingId === identity.id}
                    className="shrink-0 text-[11px] font-semibold text-zinc-500 hover:text-rose-400 border border-zinc-800 hover:border-rose-500/30 hover:bg-rose-500/10 px-3 py-1.5 rounded-lg transition-all duration-200 disabled:opacity-40 disabled:pointer-events-none"
                  >
                    {deletingId === identity.id ? t("Removing...") : t("Remove")}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslator } from "@/lib/i18n";
import { getCurrentUserAction } from "@/app/auth/actions";
import TelegramLinkingCard from "./components/TelegramLinkingCard";
import LinkedIdentitiesCard from "./components/LinkedIdentitiesCard";
import { deleteIdentityAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminProfilePage() {
  const { t } = await getTranslator();
  const currentUser = await getCurrentUserAction();

  if (!currentUser) {
    redirect("/auth/login");
  }

  const isTelegramLinked =
    currentUser.identities?.some((id) => id.provider === "telegram") || false;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-1.5">
        <h1 className="text-xl font-extrabold text-white tracking-tight sm:text-2xl">
          {t("My Profile Settings")}
        </h1>
        <p className="text-xs text-zinc-400">
          {t("Manage your administrative profile information and external platform integrations.")}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        {/* Left Column: Personal Information Panel */}
        <div className="md:col-span-1 bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 sm:p-8 space-y-6 backdrop-blur-md relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-violet-500/20 to-indigo-500/20" />
          
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-white tracking-tight uppercase tracking-wider text-zinc-400">
              {t("Account Information")}
            </h3>
            <div className="my-2 border-t border-zinc-800" />
          </div>

          <div className="space-y-4 text-xs">
            {/* Avatar block */}
            <div className="flex flex-col items-center text-center space-y-2 py-2">
              <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-violet-500 to-indigo-500 flex items-center justify-center font-extrabold text-white text-xl shadow-lg shadow-violet-500/10 border border-violet-400/20">
                {currentUser.full_name
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </div>
              <div>
                <h4 className="font-bold text-white text-sm">{currentUser.full_name}</h4>
                <span className="inline-flex px-2 py-0.5 mt-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-[9px] font-bold text-violet-400 uppercase tracking-wider">
                  {t(currentUser.role?.name || "Admin")}
                </span>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide">
                  {t("Full Name")}
                </label>
                <p className="font-semibold text-zinc-350 mt-0.5">{currentUser.full_name}</p>
              </div>

              <div>
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide">
                  {t("Email Address")}
                </label>
                <p className="font-semibold text-zinc-350 mt-0.5 break-all">{currentUser.email}</p>
              </div>

              <div>
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide">
                  {t("Account Status")}
                </label>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="font-semibold text-zinc-350">{t("Active")}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Integrations */}
        <div className="md:col-span-2 space-y-6">
          <TelegramLinkingCard initialLinked={isTelegramLinked} telegramUsername="iqissAdminBot" />
          <LinkedIdentitiesCard
            initialIdentities={currentUser.identities ?? []}
            onDelete={deleteIdentityAction}
          />
        </div>
      </div>
    </div>
  );
}

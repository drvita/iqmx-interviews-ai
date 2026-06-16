import React from "react";
import { redirect } from "next/navigation";
import { getTranslator } from "@/lib/i18n";
import { getCurrentUserAction } from "@/app/auth/actions";
import LinkedIdentitiesCard from "@/app/admin/profile/components/LinkedIdentitiesCard";
import { deleteIdentityAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function InterviewerProfilePage() {
  const { t } = await getTranslator();
  const currentUser = await getCurrentUserAction();

  if (!currentUser) {
    redirect("/auth/login");
  }

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-1.5">
        <h1 className="text-xl font-extrabold text-white tracking-tight sm:text-2xl">
          {t("My Profile Settings")}
        </h1>
        <p className="text-xs text-zinc-400">
          {t("Manage your profile information and external platform integrations.")}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        {/* Left Column: Account Info */}
        <div className="md:col-span-1 bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 sm:p-8 space-y-6 backdrop-blur-md relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-sky-500/20 to-indigo-500/20" />

          <div className="space-y-4">
            <h3 className="text-sm font-bold text-zinc-400 tracking-wide uppercase">
              {t("Account Information")}
            </h3>
            <div className="my-2 border-t border-zinc-800" />
          </div>

          <div className="space-y-4 text-xs">
            {/* Avatar */}
            <div className="flex flex-col items-center text-center space-y-2 py-2">
              <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-500 flex items-center justify-center font-extrabold text-white text-xl shadow-lg shadow-sky-500/10 border border-sky-400/20">
                {getInitials(currentUser.full_name)}
              </div>
              <div>
                <h4 className="font-bold text-white text-sm">{currentUser.full_name}</h4>
                <span className="inline-flex px-2 py-0.5 mt-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-[9px] font-bold text-sky-400 uppercase tracking-wider">
                  {t(currentUser.role?.name || "Interviewer")}
                </span>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide">
                  {t("Full Name")}
                </label>
                <p className="font-semibold text-zinc-300 mt-0.5">{currentUser.full_name}</p>
              </div>
              <div>
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide">
                  {t("Email Address")}
                </label>
                <p className="font-semibold text-zinc-300 mt-0.5 break-all">{currentUser.email}</p>
              </div>
              <div>
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide">
                  {t("Account Status")}
                </label>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="font-semibold text-zinc-300">{t("Active")}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Linked Identities */}
        <div className="md:col-span-2">
          <LinkedIdentitiesCard
            initialIdentities={currentUser.identities ?? []}
            onDelete={deleteIdentityAction}
          />
        </div>
      </div>
    </div>
  );
}

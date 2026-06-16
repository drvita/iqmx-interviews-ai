import React from "react";
import { redirect } from "next/navigation";
import { getTranslator } from "@/lib/i18n";
import { getCurrentUserAction } from "@/app/auth/actions";
import TelegramLinkingCard from "@/components/TelegramLinkingCard";
import ProfileSummaryCard from "@/components/ProfileSummaryCard";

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
          {t(
            "Manage your administrative profile information and external platform integrations.",
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        {/* Left Column: Personal Information Panel */}
        <div className="md:col-span-1 w-full">
          <ProfileSummaryCard
            fullName={currentUser.full_name}
            email={currentUser.email}
            roleName={currentUser.role?.name || "Admin"}
            gradientFrom="from-violet-500"
            gradientTo="to-indigo-500"
            badgeBg="bg-violet-500/10"
            badgeBorder="border-violet-500/20"
            badgeText="text-violet-400"
          />
        </div>
        {/* Right Column: Integrations */}
        <div className="md:col-span-2 space-y-6">
          <TelegramLinkingCard
            key={isTelegramLinked ? "linked" : "unlinked"}
            initialLinked={isTelegramLinked}
            telegramUsername="iqissAdminBot"
          />
        </div>
      </div>
    </div>
  );
}

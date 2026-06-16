"use client";

import React, { useState } from "react";
import { UserDetailResponse } from "../../actions";
import EditCandidateDialog from "../../components/EditCandidateDialog";
import { useTranslation } from "@/context/LanguageContext";

interface CandidateDetailContainerProps {
  candidate: UserDetailResponse;
}

export default function CandidateDetailContainer({
  candidate: initialCandidate,
}: CandidateDetailContainerProps) {
  const { t, lang } = useTranslation();
  const [candidate, setCandidate] = useState<UserDetailResponse>(initialCandidate);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const handleEditSuccess = (updated: UserDetailResponse) => {
    setCandidate(updated);
    showNotification(t("Candidate profile updated successfully!"));
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 5000);
  };

  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return t("Not registered");
    try {
      return new Date(dateStr).toLocaleDateString(lang === "es" ? "es-ES" : "en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const getGenderLabel = (gender: string | null | undefined) => {
    if (!gender) return t("Not registered");
    switch (gender.toLowerCase()) {
      case "male":
        return t("Male");
      case "female":
        return t("Female");
      case "other":
        return t("Other");
      case "prefer_not_to_say":
        return t("Prefer not to say");
      default:
        return gender;
    }
  };

  const getLanguageLabel = (language: string | null | undefined) => {
    if (!language) return "Español";
    return language.toLowerCase() === "en" ? t("English") : t("Spanish");
  };

  return (
    <div className="space-y-6">
      {/* Notification */}
      {notification && (
        <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-900/50 text-emerald-400 text-sm flex items-center justify-between animate-fade-in shadow-md">
          <div className="flex items-center gap-2">
            <span>✅</span>
            <span>{notification}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-emerald-500 hover:text-emerald-300 font-semibold"
          >
            {t("Close")}
          </button>
        </div>
      )}

      {/* Main Details Panel */}
      <div className="admin-panel space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800/40">
          <div>
            <h1 className="text-xl font-bold text-zinc-900 dark:text-white flex items-center gap-3">
              {candidate.full_name}
              <span
                className={
                  candidate.is_active
                    ? "admin-badge-success"
                    : "admin-badge-neutral"
                }
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    candidate.is_active
                      ? "bg-emerald-500 animate-pulse"
                      : "bg-zinc-400"
                  }`}
                />
                {candidate.is_active ? t("Active") : t("Inactive")}
              </span>
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              {t("Candidate ID:")} {candidate.id}
            </p>
          </div>
          <button
            onClick={() => setIsEditOpen(true)}
            className="admin-btn-primary"
            type="button"
          >
            ✏️ {t("Edit Profile")}
          </button>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* General Information Card */}
          <div className="space-y-4 p-4 rounded-xl bg-zinc-50/50 dark:bg-zinc-900/30 border border-zinc-150 dark:border-zinc-850/30">
            <h3 className="font-bold text-zinc-900 dark:text-white text-sm pb-2 border-b border-zinc-200 dark:border-zinc-800/40">
              {t("Account Information")}
            </h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
                  {t("Email Address")}
                </label>
                <p className="text-sm text-zinc-700 dark:text-zinc-300 font-medium">
                  {candidate.email}
                </p>
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
                  {t("Cell Phone")}
                </label>
                <p className="text-sm text-zinc-700 dark:text-zinc-300 font-medium">
                  {candidate.phone || t("Not registered")}
                </p>
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
                  {t("Created At")}
                </label>
                <p className="text-sm text-zinc-700 dark:text-zinc-300">
                  {formatDate(candidate.created_at)}
                </p>
              </div>
            </div>
          </div>

          {/* Profile Information Card */}
          <div className="space-y-4 p-4 rounded-xl bg-zinc-50/50 dark:bg-zinc-900/30 border border-zinc-150 dark:border-zinc-850/30">
            <h3 className="font-bold text-zinc-900 dark:text-white text-sm pb-2 border-b border-zinc-200 dark:border-zinc-800/40">
              {t("Candidate Profile")}
            </h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
                  {t("Birth Date")}
                </label>
                <p className="text-sm text-zinc-700 dark:text-zinc-300 font-medium">
                  {formatDate(candidate.profile?.birth_date)}
                </p>
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
                  {t("Gender")}
                </label>
                <p className="text-sm text-zinc-700 dark:text-zinc-300 font-medium">
                  {getGenderLabel(candidate.profile?.gender)}
                </p>
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
                  {t("Preferred Language")}
                </label>
                <p className="text-sm text-zinc-700 dark:text-zinc-300">
                  {getLanguageLabel(candidate.profile?.preferred_language)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Messaging Identities Card */}
        <div className="p-4 rounded-xl bg-zinc-50/50 dark:bg-zinc-900/30 border border-zinc-150 dark:border-zinc-850/30 space-y-4">
          <h3 className="font-bold text-zinc-900 dark:text-white text-sm pb-2 border-b border-zinc-200 dark:border-zinc-800/40">
            {t("Connected Chat Channels (Identities)")}
          </h3>
          {(!candidate.identities || candidate.identities.length === 0) ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {t("No chat messaging accounts connected yet.")}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {candidate.identities.map((identity) => (
                <div
                  key={identity.id}
                  className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800/50 bg-white dark:bg-zinc-950 flex items-center justify-between shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">
                      {identity.provider.toLowerCase() === "telegram" ? "✈️" : "💬"}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-zinc-800 dark:text-zinc-250 capitalize">
                        {identity.provider}
                      </p>
                      <p className="text-xs text-zinc-400 dark:text-zinc-500">
                        {t("User ID:")} {identity.provider_user_id}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-zinc-400 dark:text-zinc-650">
                    {t("Linked:")} {formatDate(identity.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Candidate Dialog */}
      {isEditOpen && (
        <EditCandidateDialog
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          onSuccess={handleEditSuccess}
          candidate={candidate}
        />
      )}
    </div>
  );
}

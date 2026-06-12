"use client";

import React from "react";
import { JobProfileResponse } from "../actions";
import AdminDialog from "../../components/AdminDialog";
import { useTranslation } from "@/context/LanguageContext";

interface ProfileDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  target: JobProfileResponse | null;
  onEditTrigger: (item: JobProfileResponse) => void;
  onDeactivateTrigger: (item: JobProfileResponse) => void;
}

export default function ProfileDetailModal({
  isOpen,
  onClose,
  target,
  onEditTrigger,
  onDeactivateTrigger,
}: ProfileDetailModalProps) {
  const { t, lang } = useTranslation();

  const formatDate = (dateString?: string) => {
    if (!dateString) return "—";
    try {
      const date = new Date(dateString);
      return date.toLocaleString(lang === "es" ? "es-ES" : "en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  if (!target) return null;

  return (
    <AdminDialog
      isOpen={isOpen}
      onClose={onClose}
      title={t("Job Profile Details (ID: #{id})").replace("#{id}", String(target.id))}
      icon="💼"
    >
      {/* Body Details */}
      <div className="space-y-5">
        {/* Title & Status */}
        <div className="grid grid-cols-3 gap-4 border-b border-zinc-200 dark:border-zinc-800/80 pb-4">
          <div className="col-span-2">
            <label className="block text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1">
              {t("Title")}
            </label>
            <span className="text-sm font-semibold text-zinc-900 dark:text-white">
              {target.title}
            </span>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1">
              {t("Status")}
            </label>
            <span className={target.is_active ? "admin-badge-success" : "admin-badge-neutral"}>
              <span className={`w-1.5 h-1.5 rounded-full ${target.is_active ? "bg-emerald-500 animate-pulse" : "bg-zinc-400"}`} />
              {target.is_active ? t("Active") : t("Deactivated")}
            </span>
          </div>
        </div>

        {/* Partner & Max Messages */}
        <div className="grid grid-cols-3 gap-4 border-b border-zinc-200 dark:border-zinc-800/80 pb-4">
          <div className="col-span-2">
            <label className="block text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1">
              {t("Partner")}
            </label>
            <span className="text-sm font-semibold text-zinc-900 dark:text-white">
              {target.partner?.name || "—"}
            </span>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1">
              {t("Max Questions Limit")}
            </label>
            <span className="text-sm font-semibold text-zinc-900 dark:text-white">
              {target.max_messages !== null && target.max_messages !== undefined ? (
                t("{count} questions").replace("{count}", String(target.max_messages))
              ) : (
                <span className="italic text-zinc-400 dark:text-zinc-500 font-normal">{t("No limit")}</span>
              )}
            </span>
          </div>
        </div>

        {/* Short Description */}
        <div className="border-b border-zinc-200 dark:border-zinc-800/80 pb-4">
          <label className="block text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1">
            {t("Short Description")}
          </label>
          <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
            {target.short_description || <span className="italic text-zinc-400 dark:text-zinc-500">{t("No short description provided")}</span>}
          </p>
        </div>

        {/* Description */}
        <div className="border-b border-zinc-200 dark:border-zinc-800/80 pb-4">
          <label className="block text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1">
            {t("Full Description")}
          </label>
          <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
            {target.description || <span className="italic text-zinc-400 dark:text-zinc-500">{t("No description provided")}</span>}
          </p>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-4 border-b border-zinc-200 dark:border-zinc-800/80 pb-4 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1">
              {t("Created At")}
            </label>
            <span className="text-zinc-700 dark:text-zinc-300 font-medium">
              {formatDate(target.created_at)}
            </span>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1">
              {t("Updated At")}
            </label>
            <span className="text-zinc-700 dark:text-zinc-300 font-medium">
              {formatDate(target.updated_at)}
            </span>
          </div>
        </div>

        {/* System Prompt Codeblock */}
        <div>
          <label className="block text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1.5">
            {t("Interviewer Specifications")}
          </label>
          <div className="w-full max-h-56 overflow-y-auto p-4 rounded-lg bg-zinc-950 dark:bg-black text-zinc-300 font-mono text-xs border border-zinc-200 dark:border-zinc-800 whitespace-pre-wrap leading-relaxed select-all">
            {target.system_prompt || <span className="italic text-zinc-500">{t("No prompt defined")}</span>}
          </div>
        </div>
      </div>

      {/* Footer / Actions toolbar */}
      <div className="admin-dialog-footer flex justify-between mt-6">
        <div>
          {target.is_active && (
            <button
              onClick={() => onDeactivateTrigger(target)}
              type="button"
              className="admin-btn-danger h-10 px-4"
            >
              {t("Deactivate Template")}
            </button>
          )}
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => onEditTrigger(target)}
            type="button"
            className="admin-btn-secondary h-10 px-4"
          >
            {t("Edit")}
          </button>
          <button
            onClick={onClose}
            type="button"
            className="admin-btn-primary h-10 px-4"
          >
            {t("Close")}
          </button>
        </div>
      </div>
    </AdminDialog>
  );
}

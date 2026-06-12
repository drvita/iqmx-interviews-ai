"use client";

import React from "react";
import { UserResponse } from "../../users/actions";
import { useTranslation } from "@/context/LanguageContext";

interface CandidatesTableProps {
  candidates: UserResponse[];
  onEdit: (candidate: UserResponse) => void;
  onDelete: (candidate: UserResponse) => void;
  onSchedule?: (candidate: UserResponse) => void;
}

export default function CandidatesTable({
  candidates,
  onEdit,
  onDelete,
  onSchedule,
}: CandidatesTableProps) {
  const { t, lang } = useTranslation();

  if (candidates.length === 0) {
    return (
      <div className="admin-table-empty">
        <div className="w-12 h-12 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 flex items-center justify-center text-xl mb-2">
          👤
        </div>
        <div>
          <h4 className="font-bold text-zinc-900 dark:text-white text-sm">
            {t("No candidates found")}
          </h4>
          <p className="text-xs text-zinc-500 mt-1">
            {t("Register new candidates to see them in this list.")}
          </p>
        </div>
      </div>
    );
  }

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString(lang === "es" ? "es-ES" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="admin-table-container">
      <div className="overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr className="admin-table-thead-tr">
              <th className="admin-table-th">{t("Name / Email")}</th>
              <th className="admin-table-th">{t("Registration Date")}</th>
              <th className="admin-table-th">{t("Status")}</th>
              <th className="admin-table-th text-right">{t("Actions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/40 text-sm">
            {candidates.map((candidate) => (
              <tr key={candidate.id} className="admin-table-tbody-tr">
                <td className="admin-table-td">
                   <div>
                     <p className="font-bold text-zinc-900 dark:text-white leading-none mb-1">
                       {candidate.full_name}
                     </p>
                     <p className="text-xs text-zinc-400 dark:text-zinc-500">
                       {candidate.email}
                     </p>
                   </div>
                </td>
                <td className="admin-table-td text-zinc-650 dark:text-zinc-400">
                  {formatDate(candidate.created_at)}
                </td>
                <td className="admin-table-td">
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
                </td>
                <td className="admin-table-td text-right">
                  <div className="inline-flex gap-2">
                    {onSchedule && (
                      <button
                        onClick={() => onSchedule(candidate)}
                        className="admin-action-btn"
                        title={t("Schedule Interview")}
                        type="button"
                      >
                        📅
                      </button>
                    )}
                    <button
                      onClick={() => onEdit(candidate)}
                      className="admin-action-btn"
                      title={t("Edit")}
                      type="button"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => onDelete(candidate)}
                      className="admin-action-btn-danger"
                      title={t("Delete")}
                      type="button"
                    >
                      🗑️
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

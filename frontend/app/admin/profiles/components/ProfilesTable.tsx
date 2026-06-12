"use client";

import React from "react";
import { JobProfileResponse } from "../actions";
import { useTranslation } from "@/context/LanguageContext";

interface ProfilesTableProps {
  items: JobProfileResponse[];
  onViewDetails: (item: JobProfileResponse) => void;
  onEdit: (item: JobProfileResponse) => void;
  onDeactivate: (item: JobProfileResponse) => void;
}

export default function ProfilesTable({
  items,
  onViewDetails,
  onEdit,
  onDeactivate,
}: ProfilesTableProps) {
  const { t, lang } = useTranslation();

  // Format date helper
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString(lang === "es" ? "es-ES" : "en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  // Safe truncation helper
  const truncateText = (text: string | null, maxLength: number) => {
    if (!text) return "—";
    const cleaned = text.trim();
    if (cleaned.length <= maxLength) return cleaned;
    return cleaned.slice(0, maxLength) + "...";
  };

  if (items.length === 0) {
    return (
      <div className="admin-table-empty">
        <div className="w-12 h-12 rounded-full bg-zinc-50 flex items-center justify-center text-zinc-400 dark:bg-zinc-800/40 mb-4">
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"
            />
          </svg>
        </div>
        <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
          {t("No job profiles found")}
        </h3>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xs leading-relaxed">
          {t(
            "Create a new job vacancy profile to start scheduling evaluations for candidates.",
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="admin-table-container">
      <div className="overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr className="admin-table-thead-tr">
              <th className="admin-table-th">{t("Title")}</th>
              <th className="admin-table-th">{t("Description")}</th>
              <th className="admin-table-th">{t("Status")}</th>
              <th className="admin-table-th">{t("Created date")}</th>
              <th className="admin-table-th text-right">{t("Actions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/40 text-sm">
            {items.map((item) => (
              <tr
                key={item.id}
                onClick={() => onViewDetails(item)}
                className="admin-table-tbody-tr cursor-pointer group"
              >
                {/* ID & Title */}
                <td className="admin-table-td">
                  <div className="font-semibold text-zinc-900 dark:text-white group-hover:text-zinc-950 dark:group-hover:text-white">
                    {item.title}
                  </div>
                  <div className="text-[10px] font-mono text-zinc-400 mt-0.5">
                    ID: #{item.id}
                  </div>
                </td>

                {/* Description */}
                <td className="admin-table-td text-zinc-500 dark:text-zinc-400 max-w-[200px] truncate">
                  {truncateText(item.short_description, 60)}
                </td>

                {/* Status */}
                <td className="admin-table-td">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      item.is_active
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/50"
                        : "bg-zinc-100 text-zinc-500 border border-zinc-200 dark:bg-zinc-900 dark:text-zinc-500 dark:border-zinc-800"
                    }`}
                  >
                    {item.is_active ? t("Active") : t("Inactive")}
                  </span>
                </td>

                {/* Created At */}
                <td className="admin-table-td text-zinc-500 dark:text-zinc-400 font-medium">
                  {formatDate(item.created_at)}
                </td>

                {/* Actions Row Toolbar */}
                <td
                  className="admin-table-td text-right"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-end gap-1.5">
                    {/* Edit Profile Button */}
                    <button
                      onClick={() => onEdit(item)}
                      title={t("Edit Job Profile")}
                      type="button"
                      className="admin-action-btn"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125"
                        />
                      </svg>
                    </button>

                    {/* Deactivate Button */}
                    {item.is_active && (
                      <button
                        onClick={() => onDeactivate(item)}
                        title={t("Deactivate Job Profile")}
                        type="button"
                        className="admin-action-btn-danger"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M14.74 9l-.346 9m-4.788 0L9 9m9.968-3a7.49 7.49 0 01-3 1.572M12 18.75V8.25m-6 3H18M9 3.75h6"
                          />
                        </svg>
                      </button>
                    )}

                    {/* View Details Button */}
                    <button
                      onClick={() => onViewDetails(item)}
                      type="button"
                      className="admin-btn-secondary h-8"
                    >
                      {t("View")}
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

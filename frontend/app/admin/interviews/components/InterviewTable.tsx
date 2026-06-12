"use client";

import React, { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { InterviewListItem } from "../actions";
import { useTranslation } from "@/context/LanguageContext";

interface InterviewTableProps {
  items: InterviewListItem[];
  onDelete: (item: InterviewListItem) => void;
  onReschedule: (item: InterviewListItem) => void;
  onStatusChange?: (item: InterviewListItem, newStatus: "pending" | "active" | "completed" | "expired" | "rejected" | "screening_error") => void;
}

export default function InterviewTable({
  items,
  onDelete,
  onReschedule,
  onStatusChange,
}: InterviewTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { t, lang } = useTranslation();
  const [copyingId, setCopyingId] = useState<string | null>(null);

  const basePath = pathname.startsWith("/interviewer") ? "/interviewer" : "/admin";

  // Format date helper
  const formatDate = (dateString: string | null) => {
    if (!dateString) return t("Not scheduled");
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString(lang === "es" ? "es-ES" : "en-US", {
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

  // Get status badge colors
  const getStatusClasses = (status: string) => {
    const s = status.toLowerCase();
    switch (s) {
      case "completed":
        return "bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30";
      case "active":
        return "bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30";
      case "rejected":
        return "bg-red-50 text-red-700 border-red-100 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30";
      case "screening_error":
        return "bg-zinc-50 text-zinc-700 border-zinc-100 dark:bg-zinc-950/20 dark:text-zinc-400 dark:border-zinc-900/30";
      case "expired":
        return "bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/30";
      default:
        return "bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30";
    }
  };

  const handleCopyLink = async (e: React.MouseEvent, uuid: string) => {
    e.stopPropagation(); // Avoid triggering row view details click
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");
    const url = `${baseUrl}/candidate/interview/${uuid}`;
    let copied = false;
    
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        copied = true;
      } catch (err) {
        console.warn("navigator.clipboard failed, using fallback:", err);
      }
    }
    
    if (!copied && typeof document !== "undefined") {
      const textArea = document.createElement("textarea");
      textArea.value = url;
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand("copy");
        copied = true;
      } catch (err) {
        console.error("Failed to copy link via fallback:", err);
      }
      document.body.removeChild(textArea);
    }
    
    if (copied) {
      setCopyingId(uuid);
      setTimeout(() => setCopyingId(null), 2000);
    }
  };

  if (items.length === 0) {
    return (
      <div className="admin-table-empty">
        <div className="w-12 h-12 rounded-full bg-zinc-50 flex items-center justify-center text-zinc-400 dark:bg-zinc-800/40 mb-4">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
          </svg>
        </div>
        <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
          {t("No interviews scheduled")}
        </h3>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xs leading-relaxed">
          {t("Create an interview invitation to send to your candidates and start evaluation.")}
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
              <th className="admin-table-th">{t("Candidate")}</th>
              <th className="admin-table-th">{t("Vacancy Profile")}</th>
              <th className="admin-table-th">{t("Partner")}</th>
              <th className="admin-table-th">{t("Scheduled Date")}</th>
              <th className="admin-table-th">{t("Status")}</th>
              <th className="admin-table-th text-right">{t("Actions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/40 text-sm">
            {items.map((item) => (
              <tr
                key={item.id}
                onClick={() => router.push(`${basePath}/interviews/${item.id}`)}
                className="admin-table-tbody-tr cursor-pointer group"
              >
                {/* Candidate Name & UUID */}
                <td className="admin-table-td">
                  <div className="font-semibold text-zinc-900 dark:text-white group-hover:text-zinc-950 dark:group-hover:text-white">
                    {item.candidate?.full_name || t("Anonymous Candidate")}
                  </div>
                  <div className="text-[10px] font-mono text-zinc-400 mt-0.5">
                    ID: #{item.id}
                  </div>
                </td>

                {/* Job Profile */}
                <td className="admin-table-td text-zinc-700 dark:text-zinc-300 font-medium">
                  {item.job_profile?.title || t("No Profile")}
                </td>

                {/* Partner */}
                <td className="admin-table-td text-zinc-600 dark:text-zinc-355 font-medium">
                  {item.job_profile?.partner?.name || "--"}
                </td>

                {/* Scheduled Date */}
                <td className="admin-table-td text-zinc-500 dark:text-zinc-400 font-medium">
                  {formatDate(item.scheduled_at)}
                </td>

                {/* Status Pill Selector */}
                <td className="admin-table-td" onClick={(e) => e.stopPropagation()}>
                  <select
                    value={item.status}
                    onChange={(e) => {
                      if (onStatusChange) {
                        onStatusChange(item, e.target.value as "pending" | "active" | "completed" | "expired" | "rejected" | "screening_error");
                      }
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border focus:outline-none transition-all cursor-pointer ${getStatusClasses(item.status)}`}
                  >
                    <option value="pending" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">{t("pending")}</option>
                    <option value="active" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">{t("active")}</option>
                    <option value="completed" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">{t("completed")}</option>
                    <option value="expired" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">{t("expired")}</option>
                    <option value="rejected" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">{t("rejected")}</option>
                    <option value="screening_error" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">{t("screening_error")}</option>
                  </select>
                </td>

                {/* Actions row toolbar */}
                <td className="admin-table-td text-right">
                  <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {/* Copy Invite Link */}
                    <button
                      onClick={(e) => handleCopyLink(e, item.uuid)}
                      title={t("Copy Invite URL")}
                      type="button"
                      className="admin-action-btn"
                    >
                      {copyingId === item.uuid ? (
                        <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                        </svg>
                      )}
                    </button>

                    {/* Reschedule Button */}
                    {item.status !== "completed" && item.status !== "expired" && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onReschedule(item);
                        }}
                        title={t("Reschedule Interview")}
                        type="button"
                        className="admin-action-btn"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                        </svg>
                      </button>
                    )}

                    {/* Delete Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(item);
                      }}
                      title={t("Delete Interview")}
                      type="button"
                      className="admin-action-btn-danger"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>

                    {/* View Details Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`${basePath}/interviews/${item.id}`);
                      }}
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

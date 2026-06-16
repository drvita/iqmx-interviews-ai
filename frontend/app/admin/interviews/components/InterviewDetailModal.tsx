"use client";

import React, { useState } from "react";
import { InterviewListItem, updateInterviewStatusAction } from "../actions";
import AdminDialog from "../../components/AdminDialog";
import { useTranslation } from "@/context/LanguageContext";

interface InterviewDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  interview: InterviewListItem | null;
  onDeleteTrigger: (interview: InterviewListItem) => void;
  onRescheduleTrigger: (interview: InterviewListItem) => void;
  onStatusChange: (updatedInterview: InterviewListItem) => void;
}

export default function InterviewDetailModal({
  isOpen,
  onClose,
  interview,
  onDeleteTrigger,
  onRescheduleTrigger,
  onStatusChange,
}: InterviewDetailModalProps) {
  const { t, lang } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const handleStatusChange = async (newStatus: "pending" | "active" | "completed" | "expired") => {
    if (!interview) return;
    setIsUpdatingStatus(true);
    try {
      await updateInterviewStatusAction(interview.id, { status: newStatus });
      onStatusChange({ ...interview, status: newStatus });
    } catch (err) {
      alert(err instanceof Error ? err.message : t("Failed to update status"));
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (!interview) return null;

  // Format Date
  const formatDate = (dateString: string | null) => {
    if (!dateString) return t("Not scheduled");
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString(lang === "es" ? "es-ES" : "en-US", {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  // Get status color styling classes
  const getStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s === "completed") {
      return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/50";
    } else if (s === "active") {
      return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/50";
    } else if (s === "expired") {
      return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/50";
    }
    return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/50";
  };

  // Generate candidate link URL
  const getInviteUrl = () => {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");
    return `${baseUrl}/candidate/interview/${interview.uuid}`;
  };

  const handleCopyLink = async () => {
    const url = getInviteUrl();
    let copiedSuccess = false;
    
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        copiedSuccess = true;
      } catch (err) {
        console.warn("navigator.clipboard failed, using fallback:", err);
      }
    }
    
    if (!copiedSuccess && typeof document !== "undefined") {
      const textArea = document.createElement("textarea");
      textArea.value = url;
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand("copy");
        copiedSuccess = true;
      } catch (err) {
        console.error("Failed to copy link via fallback:", err);
      }
      document.body.removeChild(textArea);
    }
    
    if (copiedSuccess) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <AdminDialog
      isOpen={isOpen}
      onClose={onClose}
      title={interview.candidate?.full_name || t("Anonymous Candidate")}
      icon="📅"
    >
      {/* Main Grid Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div>
          <h4 className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1">
            {t("Job vacancy Profile")}
          </h4>
          <p className="text-sm font-semibold text-zinc-900 dark:text-white">
            {interview.job_profile?.title || t("No job profile")}
          </p>
        </div>

        <div>
          <h4 className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1">
            {t("Current Status")}
          </h4>
          <div className="relative inline-flex items-center">
            <select
              value={interview.status}
              disabled={isUpdatingStatus}
              onChange={(e) => handleStatusChange(e.target.value as "pending" | "active" | "completed" | "expired")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border focus:outline-none transition-all cursor-pointer ${getStatusBadge(interview.status)}`}
            >
              <option value="pending" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">{t("Pending")}</option>
              <option value="active" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">{t("Active")}</option>
              <option value="completed" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">{t("Completed")}</option>
              <option value="expired" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">{t("Expired")}</option>
            </select>
            {isUpdatingStatus && (
              <span className="ml-2 w-3.5 h-3.5 border-2 border-zinc-500 border-t-transparent rounded-full animate-spin" />
            )}
          </div>
        </div>

        <div>
          <h4 className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1">
            {t("Scheduled Time")}
          </h4>
          <p className="text-sm text-zinc-700 dark:text-zinc-200 font-medium">
            {formatDate(interview.scheduled_at)}
          </p>
        </div>

        <div>
          <h4 className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-1">
            {t("Internal ID")}
          </h4>
          <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
            #{interview.id}
          </p>
        </div>
      </div>

      {/* Link Sharing Panel */}
      <div className="admin-panel p-4 mb-8">
        <h4 className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-2">
          {t("Candidate Invitation Link")}
        </h4>
        <div className="flex gap-2">
          <input
            type="text"
            readOnly
            value={getInviteUrl()}
            className="admin-form-input !h-9 !py-0 font-mono text-xs text-zinc-650 dark:text-zinc-400"
          />
          <button
            onClick={handleCopyLink}
            type="button"
            className="admin-btn-primary h-9"
          >
            {copied ? (
              <>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                <span>{t("Copied")}</span>
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                </svg>
                <span>{t("Copy")}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Helper Context Guidance Messages */}
      <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="text-xs text-zinc-450 dark:text-zinc-500 max-w-sm">
          {interview.status === "completed" && (
            <span>{t("This interview session is finished. To delete the interview invitation, click Delete.")}</span>
          )}
          {interview.status === "active" && (
            <span>{t("The candidate has currently opened the interview session and is taking the interview.")}</span>
          )}
          {interview.status === "pending" && (
            <span>{t("The session is ready for the candidate. Click Copy Link and share it to begin.")}</span>
          )}
          {interview.status === "expired" && (
            <span>{t("The invitation has expired. Click Delete to remove it.")}</span>
          )}
        </div>

        <div className="flex gap-3 justify-end">
          {interview.status !== "completed" && interview.status !== "expired" && (
            <button
              onClick={() => onRescheduleTrigger(interview)}
              type="button"
              className="admin-btn-secondary h-10 px-4"
            >
              <svg className="w-4 h-4 mr-1.5 inline" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5m-9-6h.008v.008H12v-.008zM12 15h.008v.008H12V15zm0 2.25h.008v.008H12v-.008z" />
              </svg>
              {t("Reschedule")}
            </button>
          )}

          <button
            onClick={() => onDeleteTrigger(interview)}
            type="button"
            className="admin-btn-danger h-10 px-4"
          >
            <svg className="w-4 h-4 mr-1.5 inline" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            {t("Delete")}
          </button>
          
          <button
            onClick={onClose}
            type="button"
            className="admin-btn-primary h-10 px-6"
          >
            {t("Close")}
          </button>
        </div>
      </div>
    </AdminDialog>
  );
}

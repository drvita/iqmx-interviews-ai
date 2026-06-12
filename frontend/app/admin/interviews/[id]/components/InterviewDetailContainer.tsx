"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { InterviewListItem, updateInterviewStatusAction } from "../../actions";
import RescheduleInterviewDialog from "../../components/RescheduleInterviewDialog";
import ResetInterviewDialog from "../../components/ResetInterviewDialog";
import MessageHistory from "./MessageHistory";
import InterviewFeedbackCard from "../../components/InterviewFeedbackCard";
import { useTranslation } from "@/context/LanguageContext";

interface InterviewDetailContainerProps {
  interview: InterviewListItem;
}

export default function InterviewDetailContainer({
  interview,
}: InterviewDetailContainerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { t, lang } = useTranslation();
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const basePath = pathname.startsWith("/interviewer") ? "/interviewer" : "/admin";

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

  const handleStatusChange = async (newStatus: "pending" | "active" | "completed" | "expired" | "rejected" | "screening_error") => {
    try {
      await updateInterviewStatusAction(interview.id, { status: newStatus });
      router.refresh();
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return t("Not recorded");
    try {
      return new Date(dateStr).toLocaleString(lang === "es" ? "es-ES" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  const getStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s === "completed") {
      return "bg-emerald-950/20 text-emerald-400 border border-emerald-900/50";
    } else if (s === "active") {
      return "bg-blue-950/20 text-blue-400 border border-blue-900/50";
    } else if (s === "rejected") {
      return "bg-rose-950/20 text-rose-400 border border-rose-900/50";
    } else if (s === "screening_error") {
      return "bg-zinc-950/20 text-zinc-400 border border-zinc-900/50";
    } else if (s === "expired") {
      return "bg-rose-950/20 text-rose-400 border border-rose-900/50";
    }
    return "bg-amber-950/20 text-amber-400 border border-amber-900/50";
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header and Back Link */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <Link
            href={`${basePath}/interviews`}
            className="text-xs text-violet-400 hover:text-violet-300 font-semibold flex items-center gap-1 mb-2 transition-colors"
          >
            {t("← Back to Interviews")}
          </Link>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
            {t("Evaluation of {name}").replace("{name}", interview.candidate?.full_name || t("Candidate"))}
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {t("Details of responses, score, and transcription of the interview.")}
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2.5">
          <button
            onClick={() => setIsRescheduleOpen(true)}
            className="admin-btn-secondary"
            type="button"
          >
            {t("📅 Reschedule")}
          </button>
          <button
            onClick={() => setIsResetOpen(true)}
            className="admin-btn-danger"
            type="button"
          >
            {t("🗑️ Delete / Reset")}
          </button>
        </div>
      </div>

      {/* Grid: Details Metadata & Score on Left, Chat Transcript on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side Panel: Metrics & Score */}
        <div className="lg:col-span-1 space-y-6">
          {/* Metadata Card */}
          <div className="admin-panel space-y-4">
            <h3 className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
              {t("Interview Information")}
            </h3>

            <div className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500">
                  {t("Candidate")}
                </label>
                <p className="font-bold text-zinc-800 dark:text-zinc-200">
                  {interview.candidate?.full_name}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                  {interview.candidate?.email}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500">
                  {t("Job Profile / Vacancy")}
                </label>
                <p className="font-semibold text-zinc-850 dark:text-zinc-300">
                  {interview.job_profile?.title}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500">
                  {t("Partner")}
                </label>
                <p className="font-semibold text-zinc-850 dark:text-zinc-300">
                  {interview.job_profile?.partner?.name || "--"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500">
                    {t("Status")}
                  </label>
                  <select
                    value={interview.status}
                    onChange={(e) => handleStatusChange(e.target.value as "pending" | "active" | "completed" | "expired" | "rejected" | "screening_error")}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border focus:outline-none transition-all cursor-pointer mt-1 ${getStatusBadge(interview.status)}`}
                  >
                    <option value="pending" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">{t("pending")}</option>
                    <option value="active" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">{t("active")}</option>
                    <option value="completed" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">{t("completed")}</option>
                    <option value="expired" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">{t("expired")}</option>
                    <option value="rejected" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">{t("rejected")}</option>
                    <option value="screening_error" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">{t("screening_error")}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500">
                    {t("Max Questions")}
                  </label>
                  <p className="font-mono text-zinc-700 dark:text-zinc-300 mt-1">
                    {interview.job_profile?.max_messages || "N/A"}
                  </p>
                </div>
              </div>

              <div className="border-t border-zinc-100 dark:border-zinc-800/60 pt-3 space-y-2">
                <div>
                  <label className="block text-xs text-zinc-400 dark:text-zinc-500">
                    {t("Scheduled For")}
                  </label>
                  <p className="text-xs text-zinc-650 dark:text-zinc-400">
                    {formatDate(interview.scheduled_at)}
                  </p>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 dark:text-zinc-500">
                    {t("Started At")}
                  </label>
                  <p className="text-xs text-zinc-650 dark:text-zinc-400">
                    {formatDate(interview.started_at)}
                  </p>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 dark:text-zinc-500">
                    {t("Completed At")}
                  </label>
                  <p className="text-xs text-zinc-650 dark:text-zinc-400">
                    {formatDate(interview.completed_at)}
                  </p>
                </div>
              </div>

              <div className="border-t border-zinc-100 dark:border-zinc-800/60 pt-3">
                <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 mb-1">
                  {t("Invitation Link")}
                </label>
                <div className="flex items-center gap-2 bg-zinc-50 border border-zinc-200 dark:bg-zinc-950 dark:border-zinc-800 p-2 rounded-lg font-mono text-xs w-full overflow-hidden select-all text-zinc-600 dark:text-zinc-400">
                  <span className="truncate flex-1">{getInviteUrl()}</span>
                  <button
                    onClick={handleCopyLink}
                    title={t("Copy link")}
                    type="button"
                    className="admin-action-btn h-7 w-7 text-[10px]"
                  >
                    {copied ? "✅" : "📋"}
                  </button>
                </div>
              </div>

              {interview.status === "rejected" && interview.rejection_reason && (
                <div className="border-t border-zinc-100 dark:border-zinc-800/60 pt-3">
                  <label className="block text-xs font-semibold text-rose-450 dark:text-rose-400 mb-1">
                    {t("Rejection Reason (IA)")}
                  </label>
                  <div className="text-xs text-rose-800 dark:text-rose-400 bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 p-2.5 rounded-lg leading-normal whitespace-pre-line">
                    {interview.rejection_reason}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Score & Evaluation Card */}
          <div className="admin-panel space-y-4">
            <h3 className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
              {t("AI Evaluation")}
            </h3>

            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800 flex flex-col items-center justify-center shadow-inner">
                <span className="text-2xl font-black text-violet-550 dark:text-violet-400">
                  {interview.score !== null && interview.score !== undefined
                    ? interview.score.toFixed(1)
                    : "--"}
                </span>
                <span className="text-[8px] text-zinc-400 uppercase font-bold tracking-widest leading-none">
                  {t("Score")}
                </span>
              </div>
              <div>
                <h4 className="text-sm font-bold text-zinc-900 dark:text-white">
                  {t("Final Outcome")}
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-normal">
                  {interview.score !== null && interview.score !== undefined
                    ? t("Evaluation generated automatically upon completing the questions flow.")
                    : t("Pending score. It will be calculated once the interview is completed.")}
                </p>
              </div>
            </div>

            {interview.summary && (
              <div className="border-t border-zinc-100 dark:border-zinc-800/60 pt-3 space-y-2">
                <label className="block text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                  {t("AI Summary")}
                </label>
                <div className="text-xs text-zinc-650 dark:text-zinc-350 leading-relaxed bg-zinc-50/50 dark:bg-zinc-950/40 border border-zinc-100 dark:border-zinc-800/50 p-3 rounded-xl whitespace-pre-line">
                  {interview.summary}
                </div>
              </div>
            )}

            {interview.cv_screening_feedback && (
              <div className="border-t border-zinc-100 dark:border-zinc-800/60 pt-3 space-y-2">
                <label className="block text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                  {t("CV Screening Analysis")}
                </label>
                <div className="text-xs text-zinc-650 dark:text-zinc-355 leading-relaxed bg-zinc-50/50 dark:bg-zinc-950/40 border border-zinc-100 dark:border-zinc-800/50 p-3 rounded-xl whitespace-pre-line">
                  {interview.cv_screening_feedback}
                </div>
              </div>
            )}
          </div>

          <InterviewFeedbackCard interviewId={interview.id} interviewStatus={interview.status} />
        </div>

        {/* Right Side Panel: Chat Message History */}
        <div className="lg:col-span-2">
          <div className="admin-panel h-full flex flex-col min-h-[500px]">
            <h3 className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-4">
              {t("Dialogue Transcript (Messages)")}
            </h3>

            <MessageHistory interviewId={interview.id} />
          </div>
        </div>
      </div>

      {/* Modals & Overlays */}
      {isRescheduleOpen && (
        <RescheduleInterviewDialog
          isOpen={isRescheduleOpen}
          onClose={() => setIsRescheduleOpen(false)}
          onSuccess={() => {
            router.refresh();
            setIsRescheduleOpen(false);
          }}
          interviewId={interview.id}
          candidateName={interview.candidate?.full_name || ""}
          currentScheduledAt={interview.scheduled_at}
        />
      )}

      {isResetOpen && (
        <ResetInterviewDialog
          isOpen={isResetOpen}
          onClose={() => setIsResetOpen(false)}
          onSuccess={() => {
            setIsResetOpen(false);
            router.push(`${basePath}/interviews`);
            router.refresh();
          }}
          interviewId={interview.id}
          candidateName={interview.candidate?.full_name || ""}
        />
      )}
    </div>
  );
}

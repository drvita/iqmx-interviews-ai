"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  getInterviewFeedbackAction,
  InterviewFeedbackResponse,
} from "@/app/admin/interviews/actions";
import InterviewFeedbackForm from "@/components/InterviewFeedbackForm";
import { useTranslation } from "@/context/LanguageContext";

interface InterviewListItem {
  id: number;
  uuid: string;
  candidate_id: number;
  job_profile_id: number;
  scheduled_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  status:
    | "pending"
    | "active"
    | "completed"
    | "expired"
    | "rejected"
    | "screening_error";
  rejection_reason?: string | null;
  job_profile: {
    title: string;
  } | null;
}

interface CandidateInterviewsListProps {
  initialItems: InterviewListItem[];
}

export default function CandidateInterviewsList({
  initialItems,
}: CandidateInterviewsListProps) {
  const [now, setNow] = useState(new Date());
  const { t, lang } = useTranslation();

  // Feedback states
  const [feedbacks, setFeedbacks] = useState<
    Record<number, InterviewFeedbackResponse | null>
  >({});
  const [feedbackModalId, setFeedbackModalId] = useState<number | null>(null);

  // Fetch feedbacks for completed interviews on mount
  useEffect(() => {
    const fetchFeedbacks = async () => {
      const completedInterviews = initialItems.filter(
        (item) => item.status === "completed",
      );
      const loaded: Record<number, InterviewFeedbackResponse | null> = {};

      for (const item of completedInterviews) {
        try {
          const list = await getInterviewFeedbackAction(item.id);
          loaded[item.id] = list.length > 0 ? list[0] : null;
        } catch (err) {
          console.error(
            `Failed to fetch feedback for interview ${item.id}:`,
            err,
          );
          loaded[item.id] = null;
        }
      }
      setFeedbacks((prev) => ({ ...prev, ...loaded }));
    };

    fetchFeedbacks();
  }, [initialItems]);

  const renderStars = (score: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      const isFull = i <= score;
      const isHalf = !isFull && i - 0.5 <= score;

      if (isFull) {
        stars.push(
          <span key={i} className="text-amber-500">
            ★
          </span>,
        );
      } else if (isHalf) {
        stars.push(
          <span
            key={i}
            className="relative inline-block text-slate-300 dark:text-slate-700"
          >
            ★
            <span className="absolute top-0 left-0 overflow-hidden w-1/2 text-amber-500 select-none">
              ★
            </span>
          </span>,
        );
      } else {
        stars.push(
          <span key={i} className="text-slate-300 dark:text-slate-700">
            ★
          </span>,
        );
      }
    }
    return stars;
  };

  // Update current time every 10 seconds to keep validations active
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return t("Not scheduled yet");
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

  const getStatusBadge = (
    status: string,
    available: boolean,
    tooEarly: boolean,
  ) => {
    const s = status.toLowerCase();
    if (s === "rejected") {
      return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20";
    }
    if (s === "screening_error") {
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20";
    }
    if (s === "completed") {
      return "candidate-badge-neutral opacity-70";
    }
    if (s === "expired") {
      return "candidate-badge-neutral opacity-60";
    }
    if (s === "active") {
      return "candidate-badge-success animate-pulse";
    }
    if (available) {
      return "candidate-badge-success animate-pulse";
    }
    if (tooEarly) {
      return "candidate-badge-neutral";
    }
    if (s === "pending") {
      return "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20";
    }
    return "candidate-badge-neutral opacity-60";
  };

  return (
    <div className="grid gap-4">
      {initialItems.map((item) => {
        const isRejected = item.status === "rejected";
        const isScreeningError = item.status === "screening_error";
        const isPending = item.status === "pending";

        const scheduledTime = item.scheduled_at
          ? new Date(item.scheduled_at)
          : null;
        const timeLimit = scheduledTime
          ? new Date(scheduledTime.getTime() + 20 * 60 * 1000)
          : null;

        let isAvailable = false;
        let isTooEarly = false;

        if (isRejected || isScreeningError) {
          // No time-based status for rejected/error
        } else if (item.status === "completed" || item.status === "expired") {
          // Already in final states
        } else if (item.status === "active") {
          isAvailable = true;
        } else if (isPending) {
          isAvailable = true;
        } else if (scheduledTime && timeLimit) {
          if (now < scheduledTime) {
            isTooEarly = true;
          } else if (now > timeLimit) {
            // Beyond scheduled window, not available
          } else {
            isAvailable = true;
          }
        } else {
          isAvailable = true;
        }

        // Display status label
        let displayStatus = item.status.toUpperCase();
        if (isRejected) displayStatus = "NOT APPROVED";
        else if (isScreeningError) displayStatus = "REVIEW PENDING";
        else if (isPending) displayStatus = "AVAILABLE NOW";
        else if (item.status === "active") {
          displayStatus = "IN_PROGRESS";
        }

        return (
          <div
            key={item.id}
            className={`candidate-panel flex flex-col gap-5 transition-all ${
              isRejected
                ? "border-rose-200/50 dark:border-rose-900/30 opacity-80"
                : isScreeningError
                  ? "border-amber-200/50 dark:border-amber-900/30"
                  : "hover:border-slate-300 dark:hover:border-slate-700/50"
            } group`}
          >
            {/* Header row */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${getStatusBadge(item.status, isAvailable, isTooEarly)}`}
                  >
                    {t(displayStatus)}
                  </span>
                </div>

                <div>
                  <h4
                    className={`text-base font-bold transition-colors ${
                      isRejected
                        ? "text-slate-500 dark:text-slate-400"
                        : "text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400"
                    }`}
                  >
                    {item.job_profile?.title || t("Job Evaluation")}
                  </h4>
                  {item.scheduled_at && (
                    <div className="mt-1">
                      {item.status === "completed" && feedbacks[item.id] ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {t("Your Experience Rating:")}
                            </span>
                            <div className="flex text-xs leading-none">
                              {renderStars(feedbacks[item.id]!.rating)}
                            </div>
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-350">
                              ({feedbacks[item.id]!.rating.toFixed(1)} / 5.0)
                            </span>
                          </div>
                          {feedbacks[item.id]!.comments && (
                            <p className="text-xs italic text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 max-w-lg leading-relaxed bg-slate-50/50 dark:bg-slate-950/20 p-2 rounded-lg border border-slate-100 dark:border-slate-850">
                              &ldquo;{feedbacks[item.id]!.comments}&rdquo;
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {t("Complete before:")}{" "}
                          <strong className="text-slate-700 dark:text-slate-300 font-medium">
                            {formatDate(item.scheduled_at)}
                          </strong>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Action buttons for non-rejected */}
              {!isRejected && !isScreeningError && (
                <div>
                  {item.status === "completed" ? (
                    feedbacks[item.id] ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-semibold select-none">
                        ✓ {t("Evaluated")}
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          setFeedbackModalId(item.id);
                        }}
                        className="candidate-btn-primary h-10 px-5 text-xs flex items-center gap-1.5"
                      >
                        ⭐ {t("Rate Experience")}
                      </button>
                    )
                  ) : isAvailable ? (
                    <Link
                      href={`/candidate/interview/${item.uuid}`}
                      className="candidate-btn-primary"
                    >
                      {item.status === "active" ? t("Resume Interview") : t("Start Interview")}
                    </Link>
                  ) : isTooEarly ? (
                    <button
                      disabled
                      className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-400 dark:text-slate-500 cursor-not-allowed select-none"
                      title={t(
                        "Please wait until the scheduled time to start.",
                      )}
                    >
                      {t("Starts Soon")}
                    </button>
                  ) : (
                    <span className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-400 dark:text-slate-600 cursor-not-allowed select-none">
                      {t("Session Closed")}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Rejected message */}
            {isRejected && (
              <div className="p-4 rounded-xl bg-rose-50/50 dark:bg-rose-950/10 border border-rose-200/50 dark:border-rose-900/30 space-y-2">
                <p className="text-sm text-rose-700 dark:text-rose-400 font-medium">
                  {t("Thank you for your application.")}
                </p>
                <p className="text-xs text-rose-600/80 dark:text-rose-400/70 leading-relaxed">
                  {t(
                    "Unfortunately, your profile does not match the requirements for this position at this time. We appreciate your interest and encourage you to apply for other positions that better align with your experience.",
                  )}
                </p>
                {item.rejection_reason && (
                  <p className="text-[11px] text-rose-500/70 dark:text-rose-500/50 italic mt-1">
                    {t("Reason:")} {item.rejection_reason}
                  </p>
                )}
              </div>
            )}

            {/* Screening error message */}
            {isScreeningError && (
              <div className="p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200/50 dark:border-amber-900/30 space-y-2">
                <p className="text-sm text-amber-700 dark:text-amber-400 font-medium">
                  {t("⏳ Your application is being reviewed")}
                </p>
                <p className="text-xs text-amber-600/80 dark:text-amber-400/70 leading-relaxed">
                  {t(
                    "There was a temporary issue processing your application. Our team will review it manually and you will be notified of the outcome.",
                  )}
                </p>
              </div>
            )}
          </div>
        );
      })}

      {/* Feedback Modal Overlay */}
      {feedbackModalId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-850">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                {t("⭐ Rate Your Experience")}
              </h3>
              <button
                onClick={() => setFeedbackModalId(null)}
                className="text-slate-400 hover:text-slate-650 dark:hover:text-slate-350"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t(
                "We value your feedback. Please share your rating and comments about the interview experience.",
              )}
            </p>

            <InterviewFeedbackForm
              interviewId={feedbackModalId}
              theme="candidate"
              submitButtonText={t("Submit")}
              onCancel={() => setFeedbackModalId(null)}
              onSuccess={(result) => {
                setFeedbacks((prev) => ({
                  ...prev,
                  [feedbackModalId]: result,
                }));
                setFeedbackModalId(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

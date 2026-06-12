"use client";

import React, { useState, useEffect } from "react";
import {
  getInterviewFeedbackAction,
  InterviewFeedbackDetailResponse,
} from "../actions";
import { getCurrentUserAction, UserMeResponse } from "@/app/auth/actions";
import InterviewFeedbackForm from "@/components/InterviewFeedbackForm";
import { useTranslation } from "@/context/LanguageContext";

interface InterviewFeedbackCardProps {
  interviewId: number;
  interviewStatus: string;
}

export default function InterviewFeedbackCard({
  interviewId,
  interviewStatus,
}: InterviewFeedbackCardProps) {
  const { t } = useTranslation();
  const [feedbacks, setFeedbacks] = useState<InterviewFeedbackDetailResponse[]>([]);
  const [currentUser, setCurrentUser] = useState<UserMeResponse | null>(null);
  const [loadingFeedbacks, setLoadingFeedbacks] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        const user = await getCurrentUserAction();
        setCurrentUser(user);
      } catch (err) {
        console.error("Failed to fetch current user:", err);
      }

      if (interviewStatus === "completed") {
        setLoadingFeedbacks(true);
        try {
          const list = await getInterviewFeedbackAction(interviewId);
          setFeedbacks(list);
        } catch (err) {
          console.error("Failed to load feedbacks:", err);
        } finally {
          setLoadingFeedbacks(false);
        }
      }
    };

    init();
  }, [interviewId, interviewStatus]);

  const renderStars = (score: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      const isFull = i <= score;
      const isHalf = !isFull && (i - 0.5) <= score;

      if (isFull) {
        stars.push(<span key={i} className="text-amber-500">★</span>);
      } else if (isHalf) {
        stars.push(
          <span key={i} className="relative inline-block text-zinc-350 dark:text-zinc-700">
            ★
            <span className="absolute top-0 left-0 overflow-hidden w-1/2 text-amber-500 select-none">
              ★
            </span>
          </span>
        );
      } else {
        stars.push(<span key={i} className="text-zinc-350 dark:text-zinc-700">★</span>);
      }
    }
    return stars;
  };

  if (interviewStatus !== "completed") return null;

  return (
    <div className="admin-panel space-y-4">
      <h3 className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider flex items-center justify-between">
        <span>{t("User Feedbacks")}</span>
        {loadingFeedbacks && (
          <span className="w-3 h-3 border-2 border-zinc-500 border-t-transparent rounded-full animate-spin" />
        )}
      </h3>

      {feedbacks.length === 0 ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400 italic">
          {t("No user feedback submitted yet.")}
        </p>
      ) : (
        <div className="space-y-4">
          {feedbacks.map((fb) => (
            <div
              key={fb.id}
              className="p-3 rounded-xl bg-zinc-50/50 dark:bg-zinc-950/20 border border-zinc-150 dark:border-zinc-800/60 space-y-2"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold text-zinc-900 dark:text-white">
                    {fb.user?.full_name || t("Unknown User")}
                  </p>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    {t(fb.user?.role?.name || "User")}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="flex text-amber-500 text-xs">
                    {renderStars(fb.rating)}
                  </div>
                  <span className="text-xs font-mono font-bold text-zinc-700 dark:text-zinc-300">
                    {fb.rating.toFixed(1)}
                  </span>
                </div>
              </div>
              {fb.comments && (
                <p className="text-xs italic text-zinc-650 dark:text-zinc-400 whitespace-pre-line leading-relaxed border-t border-zinc-100 dark:border-zinc-850 pt-1.5 mt-1.5">
                  &ldquo;{fb.comments}&rdquo;
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Form to leave feedback if this user (Interviewer/Admin) hasn't left feedback yet */}
      {currentUser &&
        (currentUser.role?.name === "Admin" || currentUser.role?.name === "Interviewer") &&
        !feedbacks.some((fb) => fb.user_id === currentUser.id) && (
          <div className="border-t border-zinc-100 dark:border-zinc-800/60 pt-4 space-y-3">
            <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
              {t("Submit Your Feedback")}
            </h4>
            <InterviewFeedbackForm
              interviewId={interviewId}
              theme="admin"
              submitButtonText={t("Submit Feedback")}
              onSuccess={async () => {
                const list = await getInterviewFeedbackAction(interviewId);
                setFeedbacks(list);
              }}
            />
          </div>
        )}
    </div>
  );
}

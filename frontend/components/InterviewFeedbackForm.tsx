"use client";

import React, { useState } from "react";
import { submitInterviewFeedbackAction, InterviewFeedbackResponse } from "@/app/admin/interviews/actions";

interface InterviewFeedbackFormProps {
  interviewId: number;
  theme?: "candidate" | "admin";
  onSuccess: (feedback: InterviewFeedbackResponse) => void;
  onCancel?: () => void;
  submitButtonText?: string;
}

export default function InterviewFeedbackForm({
  interviewId,
  theme = "admin",
  onSuccess,
  onCancel,
  submitButtonText = "Submit Feedback",
}: InterviewFeedbackFormProps) {
  const [rating, setRating] = useState<number>(5);
  const [comments, setComments] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const result = await submitInterviewFeedbackAction(interviewId, {
        rating,
        comments: comments.trim() || null,
      });
      onSuccess(result);
    } catch (err) {
      console.error("Feedback submission error:", err);
      setError(err instanceof Error ? err.message : "Failed to submit feedback.");
    } finally {
      setSubmitting(false);
    }
  };

  const isCandidate = theme === "candidate";
  const textareaFocusClass = isCandidate
    ? "focus:ring-emerald-500/25 focus:border-emerald-500"
    : "focus:ring-violet-550/20 focus:border-violet-550";

  const primaryBtnClass = isCandidate ? "candidate-btn-primary" : "admin-btn-primary";
  const secondaryBtnClass = isCandidate ? "candidate-btn-secondary" : "admin-btn-secondary";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Star rating selector */}
      <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-slate-50/50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-850">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Select Stars
        </span>
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              className="text-3xl focus:outline-none transition-transform hover:scale-125 active:scale-90"
            >
              <span className={star <= rating ? "text-amber-500" : "text-slate-300 dark:text-slate-700"}>
                ★
              </span>
            </button>
          ))}
        </div>
        <span className="text-xs font-semibold text-slate-750 dark:text-slate-350">
          {rating}.0 / 5.0
        </span>
      </div>

      {/* Comments Textarea */}
      <div className="space-y-1.5">
        <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
          Comments (Optional)
        </label>
        <textarea
          value={comments}
          onChange={(e) => setComments(e.target.value)}
          placeholder={isCandidate ? "Share your thoughts about the questions, clarity, flow..." : "Add your evaluation notes or interview comments..."}
          maxLength={1000}
          disabled={submitting}
          rows={isCandidate ? 4 : 3}
          className={`w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${textareaFocusClass} transition-all resize-none`}
        />
        <div className="text-right text-[10px] text-slate-400 dark:text-slate-500">
          {comments.length} / 1000
        </div>
      </div>

      {error && (
        <p className="text-[11px] text-rose-500 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-xl">
          ⚠️ {error}
        </p>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2 justify-end pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className={`${secondaryBtnClass} h-10 px-5 text-xs`}
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className={`${primaryBtnClass} ${onCancel ? "h-10 px-6" : "w-full h-9"} text-xs flex items-center justify-center gap-1.5`}
        >
          {submitting ? (
            <>
              <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Submitting...</span>
            </>
          ) : (
            submitButtonText
          )}
        </button>
      </div>
    </form>
  );
}

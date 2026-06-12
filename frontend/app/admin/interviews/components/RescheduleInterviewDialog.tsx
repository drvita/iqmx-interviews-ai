"use client";

import React, { useState, useEffect } from "react";
import { rescheduleInterviewAction } from "../actions";
import AdminDialog from "../../components/AdminDialog";
import { useTranslation } from "@/context/LanguageContext";

interface RescheduleInterviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  interviewId: number | null;
  candidateName: string;
  currentScheduledAt: string | null;
}

export default function RescheduleInterviewDialog({
  isOpen,
  onClose,
  onSuccess,
  interviewId,
  candidateName,
  currentScheduledAt,
}: RescheduleInterviewDialogProps) {
  const { t } = useTranslation();

  // Format standard date to datetime-local local value (YYYY-MM-DDThh:mm)
  const formatDatetimeLocal = (dateString: string | null) => {
    if (!dateString) return "";
    try {
      const d = new Date(dateString);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      const hours = String(d.getHours()).padStart(2, "0");
      const minutes = String(d.getMinutes()).padStart(2, "0");
      return `${year}-${month}-${day}T${hours}:${minutes}`;
    } catch {
      return "";
    }
  };

  const [scheduledAt, setScheduledAt] = useState(formatDatetimeLocal(currentScheduledAt));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync state when open status changes
  useEffect(() => {
    if (isOpen) {
      setScheduledAt(formatDatetimeLocal(currentScheduledAt));
      setError(null);
    }
  }, [isOpen, currentScheduledAt]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interviewId) return;
    if (!scheduledAt) {
      setError(t("Please select a date and time."));
      return;
    }

    setLoading(true);
    setError(null);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selectedDate = new Date(scheduledAt);

    if (selectedDate < today) {
      setError(t("Reschedule date cannot be a day in the past."));
      setLoading(false);
      return;
    }

    try {
      await rescheduleInterviewAction(interviewId, {
        scheduled_at: selectedDate.toISOString(),
      });

      onSuccess();
      onClose();
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(t("Failed to reschedule interview."));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminDialog
      isOpen={isOpen}
      onClose={onClose}
      title={t("Reschedule Interview")}
      icon="📅"
    >
      <div className="mb-4">
        <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
          {t("Select a new date and time for ")}
          <strong className="text-zinc-900 dark:text-white font-bold">{candidateName || t("Anonymous Candidate")}</strong>.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold border border-rose-100 dark:bg-rose-955/20 dark:text-rose-400 dark:border-rose-900/50">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Date/Time Picker */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
            {t("New Date & Time *")}
          </label>
          <input
            type="datetime-local"
            required
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="admin-form-input cursor-pointer"
          />
          <p className="text-[11px] text-zinc-400 dark:text-zinc-550 mt-2">
            {t("Guideline: Must be today or a future date.")}
          </p>
        </div>

        {/* Actions bar */}
        <div className="admin-dialog-footer">
          <button
            onClick={onClose}
            type="button"
            className="admin-btn-secondary"
          >
            {t("Cancel")}
          </button>
          <button
            type="submit"
            disabled={loading}
            className="admin-btn-primary"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>{t("Saving...")}</span>
              </>
            ) : (
              t("Confirm")
            )}
          </button>
        </div>
      </form>
    </AdminDialog>
  );
}

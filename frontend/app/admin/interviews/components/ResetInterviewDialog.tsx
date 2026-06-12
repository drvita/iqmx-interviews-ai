"use client";

import React, { useState, useEffect } from "react";
import { deleteInterviewAction } from "../actions";
import AdminDialog from "../../components/AdminDialog";
import { useTranslation } from "@/context/LanguageContext";

interface ResetInterviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  interviewId: number | null;
  candidateName: string;
}

export default function ResetInterviewDialog({
  isOpen,
  onClose,
  onSuccess,
  interviewId,
  candidateName,
}: ResetInterviewDialogProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset error on open
  useEffect(() => {
    if (isOpen) {
      setError(null);
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interviewId) return;

    setLoading(true);
    setError(null);

    try {
      await deleteInterviewAction(interviewId);
      onSuccess();
      onClose();
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(t("Failed to delete interview."));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminDialog
      isOpen={isOpen}
      onClose={onClose}
      title={t("Delete Interview Invitation")}
      icon="⚠️"
      titleClassName="text-rose-600 dark:text-rose-400"
    >
      <div className="mb-6">
        <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
          {t("Are you sure you want to permanently delete the interview invitation for candidate ")}
          <strong className="text-zinc-900 dark:text-white font-bold">{candidateName || t("unknown")}</strong>?
        </p>
        <p className="text-xs text-zinc-400 dark:text-zinc-550 mt-2 leading-relaxed">
          {t("This action will physically remove the record. Note that it will fail if the interview already has messages associated with it.")}
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold border border-rose-100 dark:bg-rose-955/20 dark:text-rose-400 dark:border-rose-900/50">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Actions bar */}
        <div className="admin-dialog-footer mt-6">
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
            className="admin-btn-danger flex items-center gap-2 h-10 px-4"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>{t("Deleting...")}</span>
              </>
            ) : (
              t("Confirm Delete")
            )}
          </button>
        </div>
      </form>
    </AdminDialog>
  );
}

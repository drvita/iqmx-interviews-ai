"use client";

import React, { useState } from "react";
import { UserResponse } from "../../users/actions";
import { deleteCandidateAction } from "../actions";
import AdminDialog from "../../components/AdminDialog";
import { useTranslation } from "@/context/LanguageContext";

interface DeleteCandidateDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (id: number) => void;
  candidate: UserResponse | null;
}

export default function DeleteCandidateDialog({
  isOpen,
  onClose,
  onSuccess,
  candidate,
}: DeleteCandidateDialogProps) {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen || !candidate) return null;

  const handleDelete = async () => {
    setError(null);
    setIsLoading(true);

    try {
      await deleteCandidateAction(candidate.id);
      onSuccess(candidate.id);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Cannot delete candidate. They might have active interviews linked.")
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AdminDialog
      isOpen={isOpen}
      onClose={onClose}
      title={t("Delete Candidate")}
      icon="⚠️"
      titleClassName="text-rose-600 dark:text-rose-400"
    >
      <div className="space-y-4">
        <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {t("Are you sure you want to permanently delete the candidate account for ")}
            <strong className="text-zinc-900 dark:text-white font-bold">
              {candidate.full_name}
            </strong>{" "}
            ({candidate.email})?
          </p>

          <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-600 dark:text-rose-400">
            <strong>{t("Warning:")}</strong> {t("This action cannot be undone and will immediately revoke all access associated with this candidate.")}
          </div>

          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-400">
              <p>{error}</p>
            </div>
          )}

          <div className="admin-dialog-footer">
            <button
              onClick={onClose}
              disabled={isLoading}
              type="button"
              className="admin-btn-secondary"
            >
              {t("Cancel")}
            </button>
            <button
              onClick={handleDelete}
              disabled={isLoading}
              type="button"
              className="admin-btn-danger flex items-center gap-2 h-10 px-4"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-rose-200 dark:border-rose-955/30 border-t-rose-600 dark:border-t-rose-400 rounded-full animate-spin" />
              ) : (
                t("Delete Candidate")
              )}
            </button>
          </div>
        </div>
    </AdminDialog>
  );
}

"use client";

import React, { useState } from "react";
import { deactivateJobProfileAction, JobProfileResponse } from "../actions";
import AdminDialog from "../../components/AdminDialog";
import { useTranslation } from "@/context/LanguageContext";

interface DeactivateProfileDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  target: JobProfileResponse | null;
}

export default function DeactivateProfileDialog({
  isOpen,
  onClose,
  onSuccess,
  target,
}: DeactivateProfileDialogProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;

    setLoading(true);
    setError(null);

    try {
      await deactivateJobProfileAction(target.id);
      onSuccess();
      onClose();
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(t("Failed to deactivate job profile."));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminDialog
      isOpen={isOpen}
      onClose={onClose}
      title={t("Deactivate Profile")}
      icon="⚠️"
      titleClassName="text-rose-600 dark:text-rose-400"
    >
      <div className="mb-6">
        <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
          {t("Are you sure you want to deactivate the vacancy profile ")}
          <strong className="text-zinc-900 dark:text-white font-bold">
            {target?.title || t("this profile")}
          </strong>?
        </p>
        <p className="text-xs text-zinc-400 dark:text-zinc-550 mt-2 leading-relaxed">
          {t("This will soft-delete the profile. It will no longer be visible in active listings or dropdown menus. Existing interviews using this template will not be affected, but no new invitations can be scheduled with this profile.")}
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold border border-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/50">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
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
            className="admin-btn-danger flex items-center gap-2 h-10 px-4"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>{t("Deactivating...")}</span>
              </>
            ) : (
              t("Confirm Deactivation")
            )}
          </button>
        </div>
      </form>
    </AdminDialog>
  );
}

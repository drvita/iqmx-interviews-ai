"use client";

import React, { useState, useEffect } from "react";
import { PartnerResponse, PartnerUpdateRequest } from "../actions";
import AdminDialog from "../../components/AdminDialog";
import { useTranslation } from "@/context/LanguageContext";

interface EditPartnerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (data: any) => void;
  partner: PartnerResponse | null;
}

export default function EditPartnerDialog({
  isOpen,
  onClose,
  onSuccess,
  partner,
}: EditPartnerDialogProps) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Sync state values when partner changes
  useEffect(() => {
    if (partner) {
      setName(partner.name);
      setIsActive(partner.is_active);
      setError(null);
    }
  }, [partner]);

  if (!isOpen || !partner) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    if (!name.trim()) {
      setError(t("Partner name is required."));
      setIsLoading(false);
      return;
    }

    const payload: PartnerUpdateRequest = {
      name: name.trim(),
      is_active: isActive,
    };

    try {
      const { updatePartnerAction } = await import("../actions");
      const updated = await updatePartnerAction(partner.id, payload);
      onSuccess(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Error updating partner."));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AdminDialog
      isOpen={isOpen}
      onClose={onClose}
      title={t("Edit Partner")}
      icon="✏️"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
            {t("Partner Name *")}
          </label>
          <input
            type="text"
            required
            disabled={isLoading}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. IQISSMexico"
            className="admin-form-input"
          />
        </div>

        <div className="flex items-center gap-3 py-2">
          <input
            type="checkbox"
            id="edit_partner_is_active"
            disabled={isLoading}
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="w-4 h-4 rounded border-zinc-350 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-violet-650 focus:ring-violet-500/30"
          />
          <label htmlFor="edit_partner_is_active" className="text-sm text-zinc-700 dark:text-zinc-300 select-none cursor-pointer">
            {t("Active partner status")}
          </label>
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-400 flex items-center gap-2">
            <span>⚠️</span>
            <p>{error}</p>
          </div>
        )}

        <div className="admin-dialog-footer">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="admin-btn-secondary"
          >
            {t("Cancel")}
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="admin-btn-primary"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-zinc-300 dark:border-white/30 border-t-zinc-900 dark:border-t-white rounded-full animate-spin" />
            ) : (
              t("Save Changes")
            )}
          </button>
        </div>
      </form>
    </AdminDialog>
  );
}

"use client";

import React, { useState } from "react";
import { PartnerCreateRequest, PartnerResponse } from "../actions";
import AdminDialog from "../../components/AdminDialog";
import { useTranslation } from "@/context/LanguageContext";

interface CreatePartnerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (data: PartnerResponse) => void;
}

export default function CreatePartnerDialog({
  isOpen,
  onClose,
  onSuccess,
}: CreatePartnerDialogProps) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    if (!name.trim()) {
      setError(t("Partner name is required."));
      setIsLoading(false);
      return;
    }

    const payload: PartnerCreateRequest = {
      name: name.trim(),
      is_active: isActive,
    };

    try {
      const { createPartnerAction } = await import("../actions");
      const newPartner = await createPartnerAction(payload);
      onSuccess(newPartner);
      // Reset form fields
      setName("");
      setIsActive(true);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Error registering partner."));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AdminDialog
      isOpen={isOpen}
      onClose={onClose}
      title={t("Create New Partner")}
      icon="🤝"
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
            placeholder="e.g. Acme Recruiting"
            className="admin-form-input"
          />
        </div>

        <div className="flex items-center gap-3 py-2">
          <input
            type="checkbox"
            id="partner_is_active"
            disabled={isLoading}
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-violet-650 focus:ring-violet-500/30"
          />
          <label htmlFor="partner_is_active" className="text-sm text-zinc-700 dark:text-zinc-300 select-none cursor-pointer">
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
              t("Save")
            )}
          </button>
        </div>
      </form>
    </AdminDialog>
  );
}

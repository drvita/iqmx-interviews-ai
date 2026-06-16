"use client";

import React, { useState } from "react";
import { createCandidateAction } from "../actions";
import { useTranslation } from "@/context/LanguageContext";

interface CreateCandidateDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (data: unknown) => void;
}

export default function CreateCandidateDialog({
  isOpen,
  onClose,
  onSuccess,
}: CreateCandidateDialogProps) {
  const { t } = useTranslation();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    if (!fullName || !email || !password) {
      setError(t("All required fields must be filled."));
      setIsLoading(false);
      return;
    }

    if (password.length < 6) {
      setError(t("Password must be at least 6 characters long."));
      setIsLoading(false);
      return;
    }

    try {
      const newCandidate = await createCandidateAction({
        full_name: fullName,
        email,
        password,
        is_active: isActive,
      });
      onSuccess(newCandidate);
      // Reset form fields
      setFullName("");
      setEmail("");
      setPassword("");
      setIsActive(true);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("Error registering candidate."),
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="admin-dialog-overlay" onClick={onClose}>
      {/* Modal Dialog */}
      <div
        className="admin-dialog-content"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4 mb-6">
          <h3 className="admin-dialog-title flex items-center gap-2">
            {t("👤 Create New Candidate")}
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-700 dark:hover:text-white transition-colors cursor-pointer"
            type="button"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
              {t("Full Name *")}
            </label>
            <input
              type="text"
              required
              disabled={isLoading}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. John Doe"
              className="admin-form-input"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
              {t("Email Address *")}
            </label>
            <input
              type="email"
              required
              disabled={isLoading}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="candidate@example.com"
              className="admin-form-input"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
              {t("Password *")}
            </label>
            <input
              type="password"
              required
              disabled={isLoading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("Minimum 6 characters")}
              className="admin-form-input"
            />
          </div>

          <div className="flex items-center gap-3 py-2">
            <input
              type="checkbox"
              id="is_active"
              disabled={isLoading}
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-violet-600 focus:ring-violet-500/30"
            />
            <label
              htmlFor="is_active"
              className="text-sm text-zinc-700 dark:text-zinc-300 select-none cursor-pointer"
            >
              {t("Active candidate account")}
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
      </div>
    </div>
  );
}

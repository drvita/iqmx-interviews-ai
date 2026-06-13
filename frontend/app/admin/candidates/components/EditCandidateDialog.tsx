"use client";

import React, { useState, useEffect } from "react";
import { UserDetailResponse, updateCandidateAction } from "../actions";
import AdminDialog from "../../components/AdminDialog";
import { useTranslation } from "@/context/LanguageContext";

interface EditCandidateDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (data: UserDetailResponse) => void;
  candidate: UserDetailResponse | null;
}

export default function EditCandidateDialog({
  isOpen,
  onClose,
  onSuccess,
  candidate,
}: EditCandidateDialogProps) {
  const { t } = useTranslation();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState("es");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Sync state values when candidate changes
  useEffect(() => {
    if (candidate) {
      setFullName(candidate.full_name);
      setEmail(candidate.email);
      setIsActive(candidate.is_active);
      setPassword(""); // Password should default empty for updates
      
      // Load profile fields
      setBirthDate(candidate.profile?.birth_date || "");
      setGender(candidate.profile?.gender || "");
      setPreferredLanguage(candidate.profile?.preferred_language || "es");
      
      setError(null);
    }
  }, [candidate]);

  if (!isOpen || !candidate) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    if (!fullName || !email) {
      setError(t("Full name and email address are required."));
      setIsLoading(false);
      return;
    }

    if (password && password.length < 6) {
      setError(t("New password must be at least 6 characters long."));
      setIsLoading(false);
      return;
    }

    const payload: any = {
      full_name: fullName,
      email,
      is_active: isActive,
      birth_date: birthDate ? birthDate : null,
      gender: gender ? gender : null,
      preferred_language: preferredLanguage,
    };

    if (password && password.trim()) {
      payload.password = password.trim();
    }

    try {
      const updatedCandidate = await updateCandidateAction(candidate.id, payload);
      onSuccess(updatedCandidate);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("Error updating candidate.")
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AdminDialog
      isOpen={isOpen}
      onClose={onClose}
      title={t("Edit Candidate")}
      icon="✏️"
    >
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
              {t("Birth Date")}
            </label>
            <input
              type="date"
              disabled={isLoading}
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="admin-form-input"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
                {t("Gender")}
              </label>
              <select
                disabled={isLoading}
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="admin-form-input"
              >
                <option value="">{t("Select gender")}</option>
                <option value="male">{t("Male")}</option>
                <option value="female">{t("Female")}</option>
                <option value="other">{t("Other")}</option>
                <option value="prefer_not_to_say">{t("Prefer not to say")}</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
                {t("Preferred Language")}
              </label>
              <select
                disabled={isLoading}
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="admin-form-input"
              >
                <option value="es">{t("Spanish")}</option>
                <option value="en">{t("English")}</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
              {t("New Password (Optional)")}
            </label>
            <input
              type="password"
              disabled={isLoading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("Leave empty to keep unchanged")}
              className="admin-form-input"
            />
          </div>

          <div className="flex items-center gap-3 py-2">
            <input
              type="checkbox"
              id="edit_is_active"
              disabled={isLoading}
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded border-zinc-350 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-violet-650 focus:ring-violet-500/30"
            />
            <label
              htmlFor="edit_is_active"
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
                t("Save Changes")
              )}
            </button>
          </div>
      </form>
    </AdminDialog>
  );
}

"use client";

import React, { useState, useEffect } from "react";
import { RoleResponse, UserResponse, UserUpdateRequest } from "../actions";
import AdminDialog from "../../components/AdminDialog";
import PartnerSelect from "../../components/PartnerSelect";
import { useTranslation } from "@/context/LanguageContext";

interface EditUserDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (data: any) => void;
  user: UserResponse | null;
  roles: RoleResponse[];
}

export default function EditUserDialog({
  isOpen,
  onClose,
  onSuccess,
  user,
  roles,
}: EditUserDialogProps) {
  const { t } = useTranslation();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState(roles[0]?.id || 2);
  const [partnerId, setPartnerId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Sync state values when user changes
  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setEmail(user.email);
      setRoleId(user.role_id);
      setPartnerId(user.partner_id?.toString() || "");
      setIsActive(user.is_active);
      setPassword(""); // Password should default empty for updates
      setError(null);
    }
  }, [user]);

  if (!isOpen || !user) return null;

  const selectedRole = roles.find((r) => r.id === roleId);
  const isInterviewer = selectedRole?.name === "Interviewer";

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

    if (isInterviewer && !partnerId) {
      setError(t("Partner is required for Interviewer accounts."));
      setIsLoading(false);
      return;
    }

    const payload: UserUpdateRequest = {
      role_id: Number(roleId),
      partner_id: isInterviewer ? Number(partnerId) : null,
      full_name: fullName,
      email,
      is_active: isActive,
    };

    if (password && password.trim()) {
      payload.password = password.trim();
    }

    try {
      const { updateUserAction } = await import("../actions");
      const updatedUser = await updateUserAction(user.id, payload);
      onSuccess(updatedUser);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Error updating user."));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AdminDialog
      isOpen={isOpen}
      onClose={onClose}
      title={t("Edit User")}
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
            placeholder="e.g. Alice Recruiter"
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
            placeholder="email@example.com"
            className="admin-form-input"
          />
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
            placeholder={t("Leave empty to keep current password")}
            className="admin-form-input"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
            {t("System Role *")}
          </label>
          <select
            disabled={isLoading}
            value={roleId}
            onChange={(e) => setRoleId(Number(e.target.value))}
            className="admin-form-input cursor-pointer"
          >
            {roles.map((role) => (
              <option key={role.id} value={role.id} className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">
                {t(role.name)} - {t(role.description || "")}
              </option>
            ))}
          </select>
        </div>

        {isInterviewer && (
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block">
              {t("Partner *")}
            </label>
            <PartnerSelect
              value={partnerId}
              onChange={setPartnerId}
            />
          </div>
        )}

        <div className="flex items-center gap-3 py-2">
          <input
            type="checkbox"
            id="edit_is_active"
            disabled={isLoading}
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="w-4 h-4 rounded border-zinc-350 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-violet-650 focus:ring-violet-500/30"
          />
          <label htmlFor="edit_is_active" className="text-sm text-zinc-700 dark:text-zinc-300 select-none cursor-pointer">
            {t("Active user account")}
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
            disabled={isLoading || (isInterviewer && !partnerId)}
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

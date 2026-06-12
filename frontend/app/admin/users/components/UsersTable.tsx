"use client";

import React from "react";
import { useTranslation } from "@/context/LanguageContext";
import { UserResponse } from "../actions";

interface UsersTableProps {
  users: UserResponse[];
  onEdit: (user: UserResponse) => void;
  onDelete: (user: UserResponse) => void;
}

export default function UsersTable({ users, onEdit, onDelete }: UsersTableProps) {
  const { t } = useTranslation();

  if (users.length === 0) {
    return (
      <div className="admin-table-empty">
        <div className="w-12 h-12 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 flex items-center justify-center text-xl mb-2">
          👥
        </div>
        <div>
          <h4 className="font-bold text-zinc-900 dark:text-white text-sm">{t("No users found")}</h4>
          <p className="text-xs text-zinc-500 mt-1">{t("Register new users to see them in this list.")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-table-container">
      <div className="overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr className="admin-table-thead-tr">
              <th className="admin-table-th">{t("Name / Email")}</th>
              <th className="admin-table-th">{t("Role")}</th>
              <th className="admin-table-th">{t("Partner")}</th>
              <th className="admin-table-th">{t("Status")}</th>
              <th className="admin-table-th text-right">{t("Actions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/40 text-sm">
            {users.map((user) => (
              <tr key={user.id} className="admin-table-tbody-tr">
                <td className="admin-table-td">
                  <div>
                    <p className="font-bold text-zinc-900 dark:text-white leading-none mb-1">{user.full_name}</p>
                    <p className="text-xs text-zinc-400 dark:text-zinc-500">{user.email}</p>
                  </div>
                </td>
                <td className="admin-table-td">
                  <span className={user.role?.name === "Admin" ? "admin-badge-violet" : "admin-badge-success"}>
                    {t(user.role?.name || "Interviewer")}
                  </span>
                </td>
                <td className="admin-table-td">
                  <span className="text-zinc-600 dark:text-zinc-300 font-medium">
                    {user.partner?.name || "--"}
                  </span>
                </td>
                <td className="admin-table-td">
                  <span className={user.is_active ? "admin-badge-success" : "admin-badge-neutral"}>
                    <span className={`w-1.5 h-1.5 rounded-full ${user.is_active ? "bg-emerald-500 animate-pulse" : "bg-zinc-400"}`} />
                    {user.is_active ? t("Active") : t("Inactive")}
                  </span>
                </td>
                <td className="admin-table-td text-right">
                  <div className="inline-flex gap-2">
                    <button
                      onClick={() => onEdit(user)}
                      className="admin-action-btn"
                      title={t("Edit")}
                      type="button"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => onDelete(user)}
                      className="admin-action-btn-danger"
                      title={t("Delete")}
                      type="button"
                    >
                      🗑️
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

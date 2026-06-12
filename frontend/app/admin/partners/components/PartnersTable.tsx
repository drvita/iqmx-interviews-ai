"use client";

import React from "react";
import { useTranslation } from "@/context/LanguageContext";
import { PartnerResponse } from "../actions";

interface PartnersTableProps {
  partners: PartnerResponse[];
  onEdit: (partner: PartnerResponse) => void;
  onDelete: (partner: PartnerResponse) => void;
}

export default function PartnersTable({ partners, onEdit, onDelete }: PartnersTableProps) {
  const { t, lang } = useTranslation();

  if (partners.length === 0) {
    return (
      <div className="admin-table-empty">
        <div className="w-12 h-12 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 flex items-center justify-center text-xl mb-2">
          🤝
        </div>
        <div>
          <h4 className="font-bold text-zinc-900 dark:text-white text-sm">{t("No partners found")}</h4>
          <p className="text-xs text-zinc-500 mt-1">{t("Register new partners to see them in this list.")}</p>
        </div>
      </div>
    );
  }

  const formatDate = (dateString: string) => {
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString(lang === "es" ? "es-ES" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  return (
    <div className="admin-table-container">
      <div className="overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr className="admin-table-thead-tr">
              <th className="admin-table-th">{t("Company / Partner Name")}</th>
              <th className="admin-table-th">{t("Status")}</th>
              <th className="admin-table-th">{t("Created At")}</th>
              <th className="admin-table-th text-right">{t("Actions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/40 text-sm">
            {partners.map((partner) => (
              <tr key={partner.id} className="admin-table-tbody-tr">
                <td className="admin-table-td">
                  <div>
                    <p className="font-bold text-zinc-900 dark:text-white leading-none mb-1">{partner.name}</p>
                    <p className="text-xs text-zinc-400 dark:text-zinc-500">ID: {partner.id}</p>
                  </div>
                </td>
                <td className="admin-table-td">
                  <span className={partner.is_active ? "admin-badge-success" : "admin-badge-neutral"}>
                    <span className={`w-1.5 h-1.5 rounded-full ${partner.is_active ? "bg-emerald-500 animate-pulse" : "bg-zinc-400"}`} />
                    {partner.is_active ? t("Active") : t("Inactive")}
                  </span>
                </td>
                <td className="admin-table-td">
                  <span className="text-zinc-500 dark:text-zinc-400">
                    {formatDate(partner.created_at)}
                  </span>
                </td>
                <td className="admin-table-td text-right">
                  <div className="inline-flex gap-2">
                    <button
                      onClick={() => onEdit(partner)}
                      className="admin-action-btn"
                      title={t("Edit")}
                      type="button"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => onDelete(partner)}
                      disabled={!partner.is_active}
                      className={`admin-action-btn-danger ${!partner.is_active ? "opacity-30 cursor-not-allowed" : ""}`}
                      title={partner.is_active ? t("Deactivate") : t("Already Inactive")}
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

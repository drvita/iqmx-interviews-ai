"use client";

import React from "react";
import { useTranslation } from "@/context/LanguageContext";

interface AdminDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  icon?: string;
  titleClassName?: string;
  children: React.ReactNode;
}

export default function AdminDialog({
  isOpen,
  onClose,
  title,
  icon,
  titleClassName = "",
  children,
}: AdminDialogProps) {
  const { t } = useTranslation();
  if (!isOpen) return null;

  return (
    <div className="admin-dialog-overlay" onClick={onClose}>
      {/* Modal Dialog */}
      <div className="admin-dialog-content" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4 mb-6">
          <h3 className={`admin-dialog-title flex items-center gap-2 ${titleClassName}`}>
            {icon && <span>{icon}</span>}
            {title}
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-700 dark:hover:text-white transition-colors cursor-pointer"
            type="button"
            title={t("Close")}
          >
            ✕
          </button>
        </div>

        {/* Content (Body/Form & Footer) */}
        {children}
      </div>
    </div>
  );
}

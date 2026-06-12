"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { useTranslation } from "@/context/LanguageContext";

export default function AdminHeaderBreadcrumb() {
  const pathname = usePathname();
  const { t } = useTranslation();

  let pageTitle = "Overview";
  if (pathname.startsWith("/admin/interviews")) {
    pageTitle = "Interviews";
  } else if (pathname.startsWith("/admin/profiles")) {
    pageTitle = "Job Profiles";
  } else if (pathname.startsWith("/admin/partners")) {
    pageTitle = "Partners";
  } else if (pathname.startsWith("/admin/users")) {
    pageTitle = "Users";
  } else if (pathname.startsWith("/admin/candidates")) {
    pageTitle = "Candidates";
  } else if (pathname.startsWith("/admin/debug")) {
    pageTitle = "Debug Room";
  } else if (pathname === "/admin/profile" || pathname.startsWith("/admin/profile/")) {
    pageTitle = "My Profile";
  }

  return (
    <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
      <span>{t("Admin Panel")}</span>
      <span>/</span>
      <span className="text-zinc-900 dark:text-white font-medium">{t(pageTitle)}</span>
    </div>
  );
}

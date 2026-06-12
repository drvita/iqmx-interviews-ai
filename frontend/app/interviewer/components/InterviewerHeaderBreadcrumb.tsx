"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { useTranslation } from "@/context/LanguageContext";

export default function InterviewerHeaderBreadcrumb() {
  const pathname = usePathname();
  const { t } = useTranslation();

  let pageTitle = "Overview";
  if (pathname.startsWith("/interviewer/interviews")) {
    pageTitle = "Interviews";
  } else if (pathname.startsWith("/interviewer/profiles")) {
    pageTitle = "Job Profiles";
  }

  return (
    <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
      <span>{t("Interviewer")}</span>
      <span>/</span>
      <span className="text-zinc-900 dark:text-white font-medium">{t(pageTitle)}</span>
    </div>
  );
}

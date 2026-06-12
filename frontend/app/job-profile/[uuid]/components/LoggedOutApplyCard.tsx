"use client";

import React from "react";
import Link from "next/link";
import { useTranslation } from "@/context/LanguageContext";

interface LoggedOutApplyCardProps {
  jobProfileUuid: string;
}

export default function LoggedOutApplyCard({ jobProfileUuid }: LoggedOutApplyCardProps) {
  const { t } = useTranslation();

  return (
    <div className="panel space-y-6 relative overflow-hidden">
      {/* Decorative gradient light */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 blur-2xl -z-10 rounded-full" />

      {/* Title */}
      <div className="space-y-1.5">
        <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100">
          {t("Apply for this Position")}
        </h3>
        <p className="text-xs text-zinc-555 dark:text-zinc-400 leading-relaxed">
          {t("Submit your application and start the interactive voice assessment. Please sign in or register to proceed.")}
        </p>
      </div>

      <div className="flex flex-col gap-3 pt-2">
        <Link
          href={`/auth/create?redirect=/job-profile/${jobProfileUuid}`}
          className="btn-primary w-full h-11 flex items-center justify-center text-xs font-bold"
        >
          {t("Create Candidate Account")}
        </Link>
        
        <Link
          href={`/auth/login?redirect=/job-profile/${jobProfileUuid}`}
          className="btn-secondary w-full h-11 flex items-center justify-center text-xs font-bold"
        >
          {t("Sign In")}
        </Link>
      </div>
    </div>
  );
}

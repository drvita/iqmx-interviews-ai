"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/context/LanguageContext";
import CreateInterviewDialog from "@/app/admin/interviews/components/CreateInterviewDialog";
import { JobProfileResponse } from "@/app/admin/interviews/actions";
import { UserResponse } from "@/app/admin/users/actions";

interface InterviewerDashboardContainerProps {
  totalInterviews: number;
  jobProfiles: JobProfileResponse[];
  candidates: UserResponse[];
  interviewerName: string;
}

export default function InterviewerDashboardContainer({
  totalInterviews,
  jobProfiles,
  candidates,
  interviewerName,
}: InterviewerDashboardContainerProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const activeJobProfiles = jobProfiles.filter((p) => p.is_active);
  const activeVacanciesCount = activeJobProfiles.length;

  const handleCreateSuccess = () => {
    setSuccessMessage(t("Interview successfully scheduled!"));
    router.refresh();
    setTimeout(() => setSuccessMessage(null), 5000);
  };

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-6 md:px-8 md:py-8 text-white shadow-md">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-56 h-56 rounded-full bg-white/10 blur-3xl" />
        <div className="relative z-10 space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">
            {t("Welcome back, {name}!").replace(
              "{name}",
              interviewerName.split(" ")[0]
            )}
          </h2>
          <p className="text-sm text-emerald-100 max-w-xl">
            {t("This is the recruiter dashboard. Monitor candidate scheduling, manage vacancy templates, and run AI interviewer configurations.")}
          </p>
        </div>
      </div>

      {/* Success Notification Alert */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-800 text-sm flex items-center justify-between dark:bg-emerald-950/20 dark:border-emerald-900/50 dark:text-emerald-400 animate-fade-in shadow-sm">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-300 font-semibold"
          >
            {t("Dismiss")}
          </button>
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Metric Card: Interviews */}
        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
              {t("Evaluations Scheduled")}
            </span>
            <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-zinc-900 dark:text-white">
              {totalInterviews}
            </span>
            <span className="text-xs font-medium text-emerald-500">
              {t("Active Logs")}
            </span>
          </div>
        </div>

        {/* Metric Card: Vacancies */}
        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
              {t("Active Vacancies")}
            </span>
            <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-zinc-900 dark:text-white">
              {activeVacanciesCount}
            </span>
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {t("Job Profiles")}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Access Dashboard */}
      <div>
        <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-4">
          {t("Quick Access Controls")}
        </h3>

        <div className="grid gap-6 sm:grid-cols-2">
          {/* Action: Create Interview */}
          <div className="group rounded-xl border border-zinc-200 bg-white p-6 shadow-sm hover:shadow-md transition-all dark:border-zinc-800 dark:bg-zinc-900 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-zinc-900 text-white flex items-center justify-center mb-4 group-hover:scale-105 transition-transform dark:bg-white dark:text-zinc-950">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h4 className="font-bold text-zinc-900 dark:text-white group-hover:text-zinc-950 dark:group-hover:text-zinc-200 transition-colors">
                {t("Schedule Interview")}
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
                {t("Create a new interview evaluation session, select vacancy profile and assign candidate.")}
              </p>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setIsCreateOpen(true)}
                className="flex-1 h-9 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors flex items-center justify-center dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-100"
              >
                {t("Launch Setup")}
              </button>
              <Link
                href="/interviewer/interviews"
                className="h-9 px-4 rounded-lg border border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800 text-zinc-900 dark:text-white text-xs font-semibold transition-colors flex items-center justify-center"
              >
                {t("View Interviews")}
              </Link>
            </div>
          </div>

          {/* Action: Create Vacancy */}
          <div className="group rounded-xl border border-zinc-200 bg-white p-6 shadow-sm hover:shadow-md transition-all dark:border-zinc-800 dark:bg-zinc-900 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-zinc-900 text-white flex items-center justify-center mb-4 group-hover:scale-105 transition-transform dark:bg-white dark:text-zinc-950">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h4 className="font-bold text-zinc-900 dark:text-white group-hover:text-zinc-950 dark:group-hover:text-zinc-200 transition-colors">
                {t("Create Vacancy")}
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
                {t("Configure vacancy profiles, adjust LLM interviewer specifications, and save templates.")}
              </p>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => router.push("/interviewer/profiles/new")}
                className="flex-1 h-9 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors flex items-center justify-center dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-100"
              >
                {t("Launch Setup")}
              </button>
              <Link
                href="/interviewer/profiles"
                className="h-9 px-4 rounded-lg border border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800 text-zinc-900 dark:text-white text-xs font-semibold transition-colors flex items-center justify-center"
              >
                {t("View Vacancies")}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Dialog for Scheduling Interview */}
      <CreateInterviewDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={handleCreateSuccess}
        jobProfiles={activeJobProfiles}
        candidates={candidates}
      />


    </div>
  );
}

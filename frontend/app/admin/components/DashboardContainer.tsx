"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/context/LanguageContext";
import CreateInterviewDialog from "../interviews/components/CreateInterviewDialog";
import CreateProfileDialog from "../profiles/components/CreateProfileDialog";
import CreateCandidateDialog from "../candidates/components/CreateCandidateDialog";
import { JobProfileResponse } from "../interviews/actions";
import { UserResponse } from "../users/actions";
interface DashboardContainerProps {
  totalInterviews: number;
  jobProfiles: JobProfileResponse[];
  totalCandidates: number;
  candidates: UserResponse[];
}

export default function DashboardContainer({
  totalInterviews,
  jobProfiles,
  totalCandidates,
  candidates,
}: DashboardContainerProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreateProfileOpen, setIsCreateProfileOpen] = useState(false);
  const [isCreateCandidateOpen, setIsCreateCandidateOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const activeJobProfiles = jobProfiles.filter((p) => p.is_active);
  const activeVacanciesCount = activeJobProfiles.length;

  const handleCreateSuccess = () => {
    setSuccessMessage(t("Interview successfully scheduled!"));
    router.refresh();
    setTimeout(() => setSuccessMessage(null), 5000);
  };

  const handleCreateProfileSuccess = () => {
    setSuccessMessage(t("Job profile template successfully created!"));
    router.refresh();
    setTimeout(() => setSuccessMessage(null), 5000);
  };

  const handleCreateCandidateSuccess = () => {
    setSuccessMessage(t("Candidate successfully registered!"));
    router.refresh();
    setTimeout(() => setSuccessMessage(null), 5000);
  };

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-8 py-8 text-white shadow-md">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-56 h-56 rounded-full bg-white/10 blur-3xl" />
        <div className="relative z-10 space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">
            {t("Welcome back, Ingeniero!")}
          </h2>
          <p className="text-sm text-violet-100 max-w-xl">
            {t("This is the administration dashboard. Monitor candidate scheduling, manage vacancy templates, and run AI interviewer configurations.")}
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
      <div className="grid gap-6 md:grid-cols-3">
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

        {/* Metric Card: Candidates */}
        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
              {t("Total Candidates")}
            </span>
            <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-zinc-900 dark:text-white">
              {totalCandidates}
            </span>
            <span className="text-xs font-medium text-emerald-500">
              {t("Registered")}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Access Dashboard */}
      <div>
        <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-4">
          {t("Quick Access Controls")}
        </h3>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {/* Action: Create Interview (Active) */}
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
            <button
              onClick={() => setIsCreateOpen(true)}
              className="mt-6 w-full h-9 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors flex items-center justify-center dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-100"
            >
              {t("Launch Setup")}
            </button>
          </div>

          {/* Action: View Evaluation List (Active) */}
          <div className="group rounded-xl border border-zinc-200 bg-white p-6 shadow-sm hover:shadow-md transition-all dark:border-zinc-800 dark:bg-zinc-900 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-zinc-900 text-white flex items-center justify-center mb-4 group-hover:scale-105 transition-transform dark:bg-white dark:text-zinc-950">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                </svg>
              </div>
              <h4 className="font-bold text-zinc-900 dark:text-white group-hover:text-zinc-950 dark:group-hover:text-zinc-200 transition-colors">
                {t("View Interviews")}
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
                {t("List scheduled interviews, reset evaluation sessions, copy invite links, and reschedule dates.")}
              </p>
            </div>
            <Link
              href="/admin/interviews"
              className="mt-6 w-full h-9 rounded-lg border border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800 text-zinc-900 dark:text-white text-xs font-semibold transition-colors flex items-center justify-center"
            >
              {t("Open List")}
            </Link>
          </div>

          {/* Action: Create Candidate (Active) */}
          <div className="group rounded-xl border border-zinc-200 bg-white p-6 shadow-sm hover:shadow-md transition-all dark:border-zinc-800 dark:bg-zinc-900 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-zinc-900 text-white flex items-center justify-center mb-4 group-hover:scale-105 transition-transform dark:bg-white dark:text-zinc-950">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
              </div>
              <h4 className="font-bold text-zinc-900 dark:text-white group-hover:text-zinc-950 dark:group-hover:text-zinc-200 transition-colors">
                {t("Create Candidate")}
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
                {t("Manually register candidate profiles, configure system access, and link to interview schedules.")}
              </p>
            </div>
            <button
              onClick={() => setIsCreateCandidateOpen(true)}
              className="mt-6 w-full h-9 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors flex items-center justify-center dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-100"
            >
              {t("Launch Setup")}
            </button>
          </div>

          {/* Action: View Candidates (Active) */}
          <div className="group rounded-xl border border-zinc-200 bg-white p-6 shadow-sm hover:shadow-md transition-all dark:border-zinc-800 dark:bg-zinc-900 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-zinc-900 text-white flex items-center justify-center mb-4 group-hover:scale-105 transition-transform dark:bg-white dark:text-zinc-950">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
              <h4 className="font-bold text-zinc-900 dark:text-white group-hover:text-zinc-950 dark:group-hover:text-zinc-200 transition-colors">
                {t("View Candidates")}
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
                {t("Explore candidate directories, search evaluations by metadata, and download profiles.")}
              </p>
            </div>
            <Link
              href="/admin/candidates"
              className="mt-6 w-full h-9 rounded-lg border border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800 text-zinc-900 dark:text-white text-xs font-semibold transition-colors flex items-center justify-center"
            >
              {t("Open List")}
            </Link>
          </div>

          {/* Action: Create Vacancy (Active) */}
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
            <button
              onClick={() => setIsCreateProfileOpen(true)}
              className="mt-6 w-full h-9 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors flex items-center justify-center dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-100"
            >
              {t("Launch Setup")}
            </button>
          </div>

          {/* Action: View Vacancies (Active) */}
          <div className="group rounded-xl border border-zinc-200 bg-white p-6 shadow-sm hover:shadow-md transition-all dark:border-zinc-800 dark:bg-zinc-900 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-zinc-900 text-white flex items-center justify-center mb-4 group-hover:scale-105 transition-transform dark:bg-white dark:text-zinc-950">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h4 className="font-bold text-zinc-900 dark:text-white group-hover:text-zinc-950 dark:group-hover:text-zinc-200 transition-colors">
                {t("View Vacancies")}
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
                {t("List templates, tweak AI evaluation criteria parameters, and view active vacancies.")}
              </p>
            </div>
            <Link
              href="/admin/profiles"
              className="mt-6 w-full h-9 rounded-lg border border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800 text-zinc-900 dark:text-white text-xs font-semibold transition-colors flex items-center justify-center"
            >
              {t("Open List")}
            </Link>
          </div>

          {/* Action: Open Debug Room (Active) */}
          <div className="group rounded-xl border border-zinc-200 bg-white p-6 shadow-sm hover:shadow-md transition-all dark:border-zinc-800 dark:bg-zinc-900 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-lg bg-zinc-950 text-white flex items-center justify-center mb-4 group-hover:scale-105 transition-transform dark:bg-white dark:text-zinc-950">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
                </svg>
              </div>
              <h4 className="font-bold text-zinc-900 dark:text-white group-hover:text-zinc-950 dark:group-hover:text-zinc-200 transition-colors">
                {t("Debug Room")}
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
                {t("Conduct live interactive voice assessments, stream audio, and inspect real-time AI behavior.")}
              </p>
            </div>
            <Link
              href="/admin/debug"
              className="mt-6 w-full h-9 rounded-lg border border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800 text-zinc-900 dark:text-white text-xs font-semibold transition-colors flex items-center justify-center"
            >
              {t("Open Debug")}
            </Link>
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

      {/* Dialog for Creating Job Profile */}
      <CreateProfileDialog
        isOpen={isCreateProfileOpen}
        onClose={() => setIsCreateProfileOpen(false)}
        onSuccess={handleCreateProfileSuccess}
      />

      {/* Dialog for Creating Candidate */}
      <CreateCandidateDialog
        isOpen={isCreateCandidateOpen}
        onClose={() => setIsCreateCandidateOpen(false)}
        onSuccess={handleCreateCandidateSuccess}
      />
    </div>
  );
}

import React from "react";
import { getInterviewsAction, getJobProfilesAction } from "@/app/admin/interviews/actions";
import { listUsersAction, UserResponse } from "@/app/admin/users/actions";
import { getCurrentUserAction } from "@/app/auth/actions";
import InterviewerDashboardContainer from "./components/InterviewerDashboardContainer";
import { getTranslator } from "@/lib/i18n";

// Ensure this route is dynamically rendered to reflect fresh statistics
export const dynamic = "force-dynamic";

export default async function InterviewerPage() {
  const { t } = await getTranslator();

  // Fetch statistics in parallel on the server
  // Each call has its own .catch() to prevent a single failure from crashing the page with 500
  const [interviewsRes, jobProfilesRes, candidatesRes, currentUser] = await Promise.all([
    getInterviewsAction({ limit: 1, offset: 0 }).catch(() => ({ total: 0, items: [] })),
    getJobProfilesAction().catch(() => ({ total: 0, items: [] })),
    listUsersAction({
      roles: process.env.CANDIDATE_ROLE_ID || "3",
      limit: 1000,
    }).catch(() => [] as UserResponse[]),
    getCurrentUserAction(),
  ]);

  const totalInterviewsCount = interviewsRes.total || 0;
  const activeJobProfiles = jobProfilesRes.items || [];
  const activeCandidates = candidatesRes.filter((c) => c.is_active) || [];
  const interviewerName = currentUser?.full_name || "Recruiter";

  return (
    <div className="space-y-6">
      {/* Top Banner Metadata */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
          {t("Overview")}
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {t("General statistics, workspace statuses, and quick management controls.")}
        </p>
      </div>

      {/* Render Client-Side Interactive Dashboard Layout */}
      <InterviewerDashboardContainer
        totalInterviews={totalInterviewsCount}
        jobProfiles={activeJobProfiles}
        candidates={activeCandidates}
        interviewerName={interviewerName}
      />
    </div>
  );
}

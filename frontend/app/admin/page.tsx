import React from "react";
import { getInterviewsAction, getJobProfilesAction } from "./interviews/actions";
import { listUsersAction, UserResponse } from "./users/actions";
import DashboardContainer from "./components/DashboardContainer";
import { getTranslator } from "@/lib/i18n";

// Ensure this route is dynamically rendered to reflect fresh statistics
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { t } = await getTranslator();

  // Fetch statistics in parallel on the server
  const [interviewsRes, jobProfilesRes, candidatesRes] = await Promise.all([
    getInterviewsAction({ limit: 1, offset: 0 }),
    getJobProfilesAction(),
    listUsersAction({
      roles: process.env.CANDIDATE_ROLE_ID || "3",
      limit: 1000,
    }).catch(() => [] as UserResponse[]),
  ]);

  const totalInterviewsCount = interviewsRes.total || 0;
  const activeJobProfiles = jobProfilesRes.items || [];
  const totalCandidatesCount = candidatesRes.length || 0;
  const activeCandidates = candidatesRes.filter((c) => c.is_active) || [];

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
      <DashboardContainer
        totalInterviews={totalInterviewsCount}
        jobProfiles={activeJobProfiles}
        totalCandidates={totalCandidatesCount}
        candidates={activeCandidates}
      />
    </div>
  );
}

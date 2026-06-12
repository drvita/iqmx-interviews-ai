import React, { Suspense } from "react";
import { getInterviewsAction, getJobProfilesAction } from "@/app/admin/interviews/actions";
import { listCandidatesAction } from "@/app/admin/candidates/actions";
import InterviewsContainer from "@/app/admin/interviews/components/InterviewsContainer";
import InterviewsSkeleton from "@/app/admin/interviews/components/InterviewsSkeleton";
import { getTranslator } from "@/lib/i18n";

// Mark this route as dynamically rendered at request time to ensure fresh data
export const dynamic = "force-dynamic";

export default async function InterviewsPage() {
  const { t } = await getTranslator();

  // Parallel fetch: retrieve initial interviews list, job profiles, and candidates on the server
  const [initialData, jobProfilesRes, candidates] = await Promise.all([
    getInterviewsAction({ limit: 10, offset: 0 }),
    getJobProfilesAction(),
    listCandidatesAction(),
  ]);

  const activeJobProfiles = jobProfilesRes.items.filter((jp) => jp.is_active) || [];
  const activeCandidates = candidates.filter((c) => c.is_active) || [];

  return (
    <div className="space-y-6">
      {/* Page Title & Breadcrumb context */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
          {t("Interviews")}
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {t("Manage candidate invitations, view current statuses, and schedule evaluations.")}
        </p>
      </div>

      <Suspense fallback={<InterviewsSkeleton />}>
        <InterviewsContainer
          initialData={initialData}
          jobProfiles={activeJobProfiles}
          candidates={activeCandidates}
        />
      </Suspense>
    </div>
  );
}

import React, { Suspense } from "react";
import { listCandidatesAction } from "./actions";
import { getJobProfilesAction } from "../interviews/actions";
import CandidatesContainer from "./components/CandidatesContainer";
import CandidatesSkeleton from "./components/CandidatesSkeleton";
import { getTranslator } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function CandidatesAdminPage() {
  const { t } = await getTranslator();
  const [initialCandidates, jobProfilesData] = await Promise.all([
    listCandidatesAction(),
    getJobProfilesAction(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
          {t("Candidates Administration")}
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {t("Register and manage candidate accounts participating in evaluation processes.")}
        </p>
      </div>

      <Suspense fallback={<CandidatesSkeleton />}>
        <CandidatesContainer
          initialCandidates={initialCandidates}
          jobProfiles={jobProfilesData.items}
        />
      </Suspense>
    </div>
  );
}

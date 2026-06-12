import React, { Suspense } from "react";
import { listJobProfilesAction } from "@/app/admin/profiles/actions";
import ProfilesContainer from "@/app/admin/profiles/components/ProfilesContainer";
import ProfilesSkeleton from "@/app/admin/profiles/components/ProfilesSkeleton";
import { getTranslator } from "@/lib/i18n";

// Mark this route as dynamically rendered at request time to ensure fresh data
export const dynamic = "force-dynamic";

export default async function JobProfilesPage() {
  const { t } = await getTranslator();
  // Fetch initial active job profiles on the server
  const initialData = await listJobProfilesAction({ limit: 10, offset: 0 });

  return (
    <div className="space-y-6">
      {/* Page Title & Breadcrumb context */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
          {t("Job Profiles")}
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {t("Configure job vacancy templates, adjust custom system LLM instructions, and manage evaluation settings.")}
        </p>
      </div>

      {/* Suspense boundary for fast initial paint using the skeleton loader */}
      <Suspense fallback={<ProfilesSkeleton />}>
        <ProfilesContainer initialData={initialData} hidePartnerSelect={true} />
      </Suspense>
    </div>
  );
}

import React from "react";
import { notFound } from "next/navigation";
import { getJobProfileByUuidAction } from "@/app/admin/profiles/actions";
import JobProfileCreateWizard from "../components/JobProfileCreateWizard";
import JobProfileDetailOrEdit from "../components/JobProfileDetailOrEdit";

export const dynamic = "force-dynamic";

interface JobProfilePageProps {
  params: Promise<{
    uuid: string;
  }>;
}

export default async function JobProfilePage({ params }: JobProfilePageProps) {
  const resolvedParams = await params;
  const uuid = resolvedParams.uuid;

  const isNew = uuid === "new";

  if (isNew) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <JobProfileCreateWizard />
      </div>
    );
  }

  try {
    const jobProfile = await getJobProfileByUuidAction(uuid);
    if (!jobProfile) {
      return notFound();
    }
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <JobProfileDetailOrEdit data={jobProfile} />
      </div>
    );
  } catch (err) {
    console.error("Error loading job profile by uuid:", err);
    return notFound();
  }
}

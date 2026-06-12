"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { JobProfileResponse } from "@/app/admin/profiles/actions";
import JobProfileDetailContainer from "./JobProfileDetailContainer";
import JobProfileEditForm from "./JobProfileEditForm";

interface JobProfileDetailOrEditProps {
  data: JobProfileResponse;
}

export default function JobProfileDetailOrEdit({
  data,
}: JobProfileDetailOrEditProps) {
  const [isEditing, setIsEditing] = useState(false);
  const router = useRouter();

  const handleSuccess = () => {
    setIsEditing(false);
    router.refresh();
  };

  if (isEditing) {
    return (
      <JobProfileEditForm
        data={data}
        onSuccess={handleSuccess}
        onCancel={() => setIsEditing(false)}
      />
    );
  }

  return (
    <JobProfileDetailContainer
      data={data}
      onEdit={() => setIsEditing(true)}
    />
  );
}

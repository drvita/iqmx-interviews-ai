import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCandidateDetailAction } from "../actions";
import CandidateDetailContainer from "./components/CandidateDetailContainer";
import { getTranslator } from "@/lib/i18n";

interface CandidateDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export const dynamic = "force-dynamic";

export default async function CandidateDetailPage({
  params,
}: CandidateDetailPageProps) {
  const { t } = await getTranslator();
  const { id: idParam } = await params;
  const id = parseInt(idParam, 10);

  if (isNaN(id)) {
    return notFound();
  }

  let candidate = null;
  try {
    candidate = await getCandidateDetailAction(id);
  } catch (err) {
    console.error("Failed to load candidate detail:", err);
  }

  if (!candidate) {
    return notFound();
  }

  return (
    <div className="space-y-6">
      <CandidateDetailContainer candidate={candidate} />
    </div>
  );
}

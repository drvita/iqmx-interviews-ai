import React from "react";
import { notFound } from "next/navigation";
import { getInterviewByIdAction } from "../actions";
import InterviewDetailContainer from "./components/InterviewDetailContainer";

interface InterviewPageProps {
  params: Promise<{
    id: string;
  }>;
}

export const dynamic = "force-dynamic";

export default async function InterviewPage({ params }: InterviewPageProps) {
  const resolvedParams = await params;
  const interviewId = parseInt(resolvedParams.id, 10);
  
  if (isNaN(interviewId)) {
    return notFound();
  }

  try {
    const interview = await getInterviewByIdAction(interviewId);
    if (!interview) {
      return notFound();
    }

    return (
      <div className="space-y-6">
        <InterviewDetailContainer interview={interview} />
      </div>
    );
  } catch (err) {
    console.error("Error loading interview details page:", err);
    return notFound();
  }
}

import React from "react";
import { notFound } from "next/navigation";
import { getCurrentUserAction } from "@/app/auth/actions";
import { getInterviewsAction } from "@/app/admin/interviews/actions";
import CandidateInterviewsList from "./components/CandidateInterviewsList";
import CandidateRequirements from "./components/CandidateRequirements";
import RecommendedJobs from "./components/RecommendedJobs";
import { getTranslator } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function CandidateDashboardPage() {
  const currentUser = await getCurrentUserAction();

  if (!currentUser) {
    return notFound();
  }

  const { t } = await getTranslator();

  // Fetch interviews associated with the candidate's email
  const interviewsData = await getInterviewsAction({
    candidate_email: currentUser.email,
    limit: 50,
    offset: 0,
  });

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="candidate-panel bg-gradient-to-r from-emerald-50/50 to-slate-50/50 dark:from-emerald-950/20 dark:to-slate-900/10 space-y-2">
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white">
            {t("Welcome back, {name}!").replace(
              "{name}",
              currentUser.full_name.split(" ")[0],
            )}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
            {t(
              "This is your Candidate Portal. Here you can view and access all your scheduled AI interviews, update details, or complete pending evaluations.",
            )}
          </p>
        </div>

        {/* Requirements Warnings */}
        <CandidateRequirements />

        {/* Recommended Jobs */}
        <RecommendedJobs />

        {/* Interviews List Section */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            {t("Your Interview Invitations")}
          </h3>

          {interviewsData.items.length === 0 ? (
            <div className="candidate-panel border-dashed rounded-2xl p-12 text-center space-y-3 bg-slate-100/30 dark:bg-slate-900/10">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 text-xl mx-auto">
                📅
              </div>
              <h4 className="text-sm font-bold text-slate-700 dark:text-slate-350">
                {t("No interviews scheduled yet")}
              </h4>
              <p className="text-xs text-slate-450 dark:text-slate-500 max-w-sm mx-auto leading-relaxed">
                {t(
                  "Contact your recruiter or the system administrator if you believe this is an error, or wait for an invitation to be scheduled.",
                )}
              </p>
            </div>
          ) : (
            <CandidateInterviewsList
              initialItems={
                interviewsData.items as unknown as Parameters<
                  typeof CandidateInterviewsList
                >[0]["initialItems"]
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}

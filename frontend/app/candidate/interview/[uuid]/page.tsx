import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getCurrentUserAction } from "@/app/auth/actions";
import { getInterviewByUuidAction } from "@/app/admin/interviews/actions";
import InterviewLobby from "@/components/candidate/InterviewLobby";
import InterviewSkeleton from "@/components/candidate/InterviewSkeleton";
import { getTranslator } from "@/lib/i18n";

interface PageProps {
  params: Promise<{ uuid: string }>;
}

export default async function CandidateInterviewPage({ params }: PageProps) {
  const { uuid } = await params;
  const { t } = await getTranslator();

  // Basic UUID format validation before hitting the API
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(uuid)) {
    notFound();
  }

  const currentUser = await getCurrentUserAction();
  if (!currentUser) {
    return notFound();
  }

  try {
    const interview = await getInterviewByUuidAction(uuid);

    // Validate that the interview belongs to the logged-in candidate ONLY if they are a Candidate
    const isCandidate = currentUser.role?.name === "Candidate";

    if (isCandidate) {
      if (!interview.candidate || interview.candidate.email.toLowerCase() !== currentUser.email.toLowerCase()) {
        return notFound();
      }

      // 1. If status is rejected, or screening_error, show 404
      if (interview.status === "rejected" || interview.status === "screening_error") {
        return notFound();
      }

      // 2. If status is completed, show completed screen
      if (interview.status === "completed") {
        return (
          <div className="flex-1 flex items-center justify-center p-6 bg-zinc-50 dark:bg-zinc-950 min-h-[calc(100vh-4rem)]">
            <div className="panel max-w-md w-full text-center p-8 space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-3xl mx-auto">
                ✅
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
                  {t("Interview Completed")}
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  {t("This interview has already been completed. Thank you for your time!")}
                </p>
              </div>
              <Link
                href="/candidate"
                className="btn-secondary w-full h-11 flex items-center justify-center text-xs font-bold"
              >
                {t("Go to Dashboard")}
              </Link>
            </div>
          </div>
        );
      }

      // 3. If status is expired, show expired screen
      if (interview.status === "expired") {
        return (
          <div className="flex-1 flex items-center justify-center p-6 bg-zinc-50 dark:bg-zinc-950 min-h-[calc(100vh-4rem)]">
            <div className="panel max-w-md w-full text-center p-8 space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center text-3xl mx-auto">
                ⚠️
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
                  {t("Interview Access Expired")}
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  {t("The access window for this interview has closed.")}
                </p>
                <p className="text-xs text-zinc-400 dark:text-zinc-500">
                  {t("Please contact your recruiter or the talent acquisition team to request a reschedule.")}
                </p>
              </div>
              <Link
                href="/candidate"
                className="btn-secondary w-full h-11 flex items-center justify-center text-xs font-bold"
              >
                {t("Go to Dashboard")}
              </Link>
            </div>
          </div>
        );
      }

      // 4. If status is active, validate the scheduled time window
      if (interview.status === "active" && interview.scheduled_at && !interview.started_at) {
        const now = new Date();
        const scheduledTime = new Date(interview.scheduled_at);
        const timeLimit = new Date(scheduledTime.getTime() + 20 * 60 * 1000);

        if (now < scheduledTime) {
          return (
            <div className="flex-1 flex items-center justify-center p-6 bg-zinc-50 dark:bg-zinc-950 min-h-[calc(100vh-4rem)]">
              <div className="panel max-w-md w-full text-center p-8 space-y-6">
                <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center text-3xl mx-auto animate-pulse">
                  🕒
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
                    {t("Interview Not Available Yet")}
                  </h2>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    {t("Your interview is scheduled for {time}.").replace("{time}", scheduledTime.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }))}
                  </p>
                  <p className="text-xs text-zinc-400 dark:text-zinc-500">
                    {t("Please return to the lobby at the scheduled time. You will have a 20-minute window to start your session once it begins.")}
                  </p>
                </div>
                <Link
                  href="/candidate"
                  className="btn-secondary w-full h-11 flex items-center justify-center text-xs font-bold"
                >
                  {t("Go to Dashboard")}
                </Link>
              </div>
            </div>
          );
        }

        if (now > timeLimit) {
          return (
            <div className="flex-1 flex items-center justify-center p-6 bg-zinc-50 dark:bg-zinc-950 min-h-[calc(100vh-4rem)]">
              <div className="panel max-w-md w-full text-center p-8 space-y-6">
                <div className="w-16 h-16 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center text-3xl mx-auto">
                  ⚠️
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
                    {t("Interview Access Expired")}
                  </h2>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    {t("The access window for this interview closed 20 minutes after the scheduled time of {time}.").replace("{time}", scheduledTime.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }))}
                  </p>
                  <p className="text-xs text-zinc-400 dark:text-zinc-500">
                    {t("Please contact your recruiter or the talent acquisition team to request a reschedule.")}
                  </p>
                </div>
                <Link
                  href="/candidate"
                  className="btn-secondary w-full h-11 flex items-center justify-center text-xs font-bold"
                >
                  {t("Go to Dashboard")}
                </Link>
              </div>
            </div>
          );
        }
      }
    }

    return (
      <Suspense fallback={<InterviewSkeleton />}>
        <InterviewLobby interview={interview} />
      </Suspense>
    );
  } catch (err) {
    console.error("Failed to load candidate interview by UUID:", err);
    return notFound();
  }
}

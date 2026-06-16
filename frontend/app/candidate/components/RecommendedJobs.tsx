import React from "react";
import Link from "next/link";
import { getUserCvsAction, getMatchingJobsAction } from "@/app/auth/actions";
import { getTranslator } from "@/lib/i18n";

export default async function RecommendedJobs() {
  const { t } = await getTranslator();
  const userCvs = await getUserCvsAction();
  const matchingJobs = await getMatchingJobsAction();

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <span className="text-emerald-500">✨</span> {t("Recommended Jobs")}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t(
              "We match your uploaded CVs with open vacancies using AI. Complete your CV to see matches.",
            )}
          </p>
        </div>
      </div>

      {userCvs.length === 0 ? (
        <div className="candidate-panel border-dashed rounded-2xl p-8 text-center space-y-3 bg-slate-100/30 dark:bg-slate-900/10">
          <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 text-lg mx-auto">
            📄
          </div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-350">
            {t("Please upload a CV to receive personalized job matches.")}
          </p>
          <Link
            href="/candidate/profile"
            className="inline-flex items-center text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            {t("Resolve here")} →
          </Link>
        </div>
      ) : (
        (() => {
          const filteredMatches = matchingJobs.filter(
            (m) => m.match_percentage >= parseInt(process.env.MATCH_THRESHOLD || '58', 10),
          );
          if (filteredMatches.length === 0) {
            return (
              <div className="candidate-panel border-dashed rounded-2xl p-8 text-center bg-slate-100/30 dark:bg-slate-900/10 text-slate-500 dark:text-slate-400">
                <p className="text-sm font-semibold">
                  {t("No recommended jobs found at this moment.")}
                </p>
              </div>
            );
          }
          return (
            <div className="flex gap-4 overflow-x-auto pb-4 pt-1 snap-x scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800 scrollbar-track-transparent pr-1">
              {filteredMatches.slice(0, 10).map((match) => {
                const pct = Math.round(match.match_percentage);
                // Dynamic colors for match percentage indicator (>= 90% is green, < 90% is blue)
                let badgeBg =
                  "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-500/20";
                if (pct < 90) {
                  badgeBg =
                    "bg-blue-500/10 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400 border border-blue-500/20";
                }

                return (
                  <div
                    key={match.job_profile.uuid}
                    className="candidate-panel hover:border-slate-350 dark:hover:border-slate-700 hover:shadow-md transition-all duration-200 flex flex-col justify-between gap-4 py-5 px-6 min-w-[280px] sm:min-w-[320px] max-w-[350px] shrink-0 snap-start"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-slate-800 dark:text-slate-150 text-sm md:text-base leading-snug line-clamp-2">
                          {match.job_profile.title}
                        </h4>
                      </div>

                      <div className="flex items-center">
                        <span
                          className={`inline-flex items-center text-[10px] md:text-xs font-semibold px-2.5 py-0.5 rounded-full ${badgeBg}`}
                        >
                          {t("Match Score")}
                        </span>
                      </div>

                      {match.job_profile.short_description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {match.job_profile.short_description}
                        </p>
                      )}
                    </div>

                    <div className="space-y-3 mt-auto pt-3 border-t border-slate-100 dark:border-slate-800/60">
                      <Link
                        href={`/job-profile/${match.job_profile.uuid}`}
                        className="candidate-btn-secondary w-full text-center justify-center flex items-center gap-1.5 font-bold hover:scale-[1.01] active:scale-[0.99] transition-all"
                      >
                        <span>{t("View vacancy")}</span>
                        <svg
                          className="w-3.5 h-3.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M8.25 4.5l7.5 7.5-7.5 7.5"
                          />
                        </svg>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()
      )}
    </div>
  );
}

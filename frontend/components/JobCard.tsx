import Link from "next/link";
import { getTranslator } from "@/lib/i18n";

export interface JobProfileCardData {
  uuid: string;
  title: string;
  short_description: string | null;
  created_at: string;
  tag?: string | null;
}

interface JobCardProps {
  job: JobProfileCardData;
}

export default async function JobCard({ job }: JobCardProps) {
  const { t, lang } = await getTranslator();
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString(lang === "es" ? "es-ES" : "en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return t("Recently");
    }
  };

  return (
    <Link
      href={`/job-profile/${job.uuid}`}
      className="panel hover:border-zinc-300 dark:hover:border-zinc-700 hover:translate-y-[-2px] hover:shadow-lg hover:shadow-indigo-500/[0.02] flex flex-col justify-between group cursor-pointer"
    >
      <div>
        {/* Card Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <h3 className="font-bold text-zinc-900 dark:text-zinc-100 text-base group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            {job.title}
          </h3>
          {job.tag === "ending_soon" && (
            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-rose-100/80 dark:bg-rose-950/60 text-rose-800 dark:text-rose-400 border border-rose-200/50 dark:border-rose-900/40">
              {t("Ending soon")}
            </span>
          )}
          {job.tag === "hot" && (
            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-orange-100/80 dark:bg-orange-950/60 text-orange-800 dark:text-orange-400 border border-orange-200/50 dark:border-orange-900/40">
              {t("Hot")}
            </span>
          )}
          {job.tag === "new" && (
            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-900/40">
              {t("New")}
            </span>
          )}
          {job.tag === "premium" && (
            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-100/80 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-900/40">
              {t("Premium")}
            </span>
          )}
        </div>

        {/* Short description */}
        <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed mb-6 line-clamp-2">
          {job.short_description ||
            t(
              "Explore and apply to this job role by initiating the voice interviewer evaluation.",
            )}
        </p>
      </div>

      {/* Card Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-zinc-100 dark:border-zinc-900/80 mt-auto text-[11px]">
        <span className="text-zinc-450 dark:text-zinc-500 font-semibold">
          {t("Posted on")} {formatDate(job.created_at)}
        </span>

        <div className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-bold group-hover:text-indigo-500 dark:group-hover:text-indigo-300 transition-colors">
          <span>{t("Details")}</span>
          <svg
            className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 transition-transform"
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
        </div>
      </div>
    </Link>
  );
}

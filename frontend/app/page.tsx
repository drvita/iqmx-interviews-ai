import Image from "next/image";
import { getPublicJobProfilesAction, PublicJobProfileResponse } from "@/app/admin/profiles/actions";
import Footer from "@/components/Footer";
import { getTranslator } from "@/lib/i18n";
import JobCard from "@/components/JobCard";

export const revalidate = 0; // Disable static cache for real-time lists

export default async function JobBoardPage() {
  const { t } = await getTranslator();
  let jobs: PublicJobProfileResponse[] = [];
  let errorMsg = "";

  try {
    const data = await getPublicJobProfilesAction({ limit: 12 });
    jobs = data.items || [];
  } catch (err) {
    console.error("Failed to load public job profiles:", err);
    errorMsg = t(
      "We are unable to load our available positions at this moment. Please check back later.",
    );
  }

  return (
    <div className="bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 min-h-screen flex flex-col font-sans transition-colors">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-12 sm:py-20 border-b border-zinc-200 dark:border-zinc-900 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-brand-100/20 via-zinc-50 to-zinc-50 dark:from-brand-950/20 dark:via-zinc-950 dark:to-zinc-950">
        {/* Decorative lights */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[280px] sm:w-[500px] h-[180px] sm:h-[250px] bg-gradient-to-b from-brand-500/10 to-transparent blur-3xl -z-10" />
        <div className="absolute top-12 left-1/3 w-[200px] sm:w-[300px] h-[100px] sm:h-[150px] bg-gradient-to-b from-cyan-500/5 to-transparent blur-3xl -z-10 animate-pulse" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Column: Text Content */}
            <div className="lg:col-span-6 text-center lg:text-left flex flex-col items-center lg:items-start">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-semibold bg-brand-100/50 dark:bg-brand-950/40 border border-brand-200/50 dark:border-brand-900/50 text-brand-700 dark:text-brand-400 mb-5 sm:mb-6 select-none">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-ping" />
                {t("AI-Driven Recruiting Platform")}
              </span>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-zinc-900 dark:text-white leading-tight">
                {t("Find Your Next Career Move")}
              </h1>
              <p className="text-zinc-550 dark:text-zinc-400 text-sm sm:text-base md:text-lg mt-4 max-w-xl leading-relaxed px-2 sm:px-0">
                {t(
                  "Apply today and experience our premium interactive voice assessment. Show your true potential through real-time conversations.",
                )}
              </p>
            </div>

            {/* Right Column: Hero Graphic Illustration */}
            <div className="lg:col-span-6 flex justify-center w-full mt-6 lg:mt-0 animate-in fade-in duration-700">
              <div className="relative w-full max-w-[420px] aspect-square rounded-2xl overflow-hidden border border-zinc-250 dark:border-zinc-800 shadow-2xl bg-zinc-900/10 backdrop-blur-md">
                <Image
                  src="/welcoming_avatar.png"
                  alt="Interviewer AI Welcoming Assistant"
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 420px"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vacancies Grid Section */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-12">
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-zinc-200 dark:border-zinc-900">
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              {t("Open Vacancies")}
            </h2>
            <p className="text-xs text-zinc-500">
              {t("Explore active vacancies currently hiring")}
            </p>
          </div>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
            {jobs.length} {t("Positions Available")}
          </span>
        </div>

        {errorMsg ? (
          <div className="p-4 rounded-xl bg-rose-500/10 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-sm font-semibold text-center max-w-lg mx-auto py-8">
            {errorMsg}
          </div>
        ) : jobs.length === 0 ? (
          <div className="text-center py-20 bg-zinc-100/50 dark:bg-zinc-900/20 border border-zinc-200 dark:border-zinc-900 rounded-2xl max-w-xl mx-auto px-6">
            <div className="w-12 h-12 rounded-full bg-zinc-200 dark:bg-zinc-900 flex items-center justify-center text-zinc-500 mx-auto mb-4">
              💼
            </div>
            <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-200">
              {t("No active vacancies found")}
            </h3>
            <p className="text-xs text-zinc-455 dark:text-zinc-500 mt-1 max-w-xs mx-auto leading-relaxed">
              {t(
                "We don't have any open job positions right now. Please check back later or contact your recruiter.",
              )}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobs.map((job) => (
              <JobCard key={job.uuid} job={job} />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

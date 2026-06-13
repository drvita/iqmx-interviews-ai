import Image from "next/image";
import Link from "next/link";
import { getPublicJobProfilesAction, PublicJobProfileResponse } from "@/app/admin/profiles/actions";
import Footer from "@/components/Footer";
import { getTranslator } from "@/lib/i18n";
import JobCarousel from "@/components/JobCarousel";

export const revalidate = 0;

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

      {/* ── Hero Section ── */}
      <section className="relative overflow-hidden py-12 sm:py-20 border-b border-zinc-200 dark:border-zinc-900 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-brand-100/20 via-zinc-50 to-zinc-50 dark:from-brand-950/20 dark:via-zinc-950 dark:to-zinc-950">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[280px] sm:w-[500px] h-[180px] sm:h-[250px] bg-gradient-to-b from-brand-500/10 to-transparent blur-3xl -z-10" />
        <div className="absolute top-12 left-1/3 w-[200px] sm:w-[300px] h-[100px] sm:h-[150px] bg-gradient-to-b from-cyan-500/5 to-transparent blur-3xl -z-10 animate-pulse" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Column */}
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

            {/* Right Column: Hero image */}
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

      <main className="flex-1 w-full">

        {/* ── Open Vacancies Carousel ── */}
        <section className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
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
          ) : (
            <JobCarousel jobs={jobs} />
          )}
        </section>

        {/* ── Telegram CTA ── */}
        <section className="border-y border-zinc-200 dark:border-zinc-900 bg-gradient-to-br from-sky-50 via-white to-indigo-50 dark:from-zinc-900 dark:via-zinc-950 dark:to-sky-950/20 py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">

              {/* Text */}
              <div>
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold bg-sky-100 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800/50 text-sky-700 dark:text-sky-400 mb-5 select-none uppercase tracking-wider">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                  </svg>
                  Telegram
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white leading-tight mb-4">
                  {t("Register via our Telegram bot")}
                </h2>
                <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-lg mb-6">
                  {t(
                    "Start your registration process directly from Telegram. Our AI agent will guide you step by step to complete your profile and apply to open vacancies — no app download needed.",
                  )}
                </p>
                <a
                  href="https://t.me/iqissAdminBot"
                  target="_blank"
                  rel="noopener noreferrer"
                  id="cta-telegram-register"
                  className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-600 active:bg-sky-700 text-white font-bold text-sm shadow-lg shadow-sky-500/20 transition-all hover:-translate-y-0.5"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                  </svg>
                  {t("Start on Telegram")}
                </a>
              </div>

              {/* Steps */}
              <div className="flex flex-col gap-4">
                {[
                  {
                    icon: "💬",
                    title: t("Chat with our AI agent"),
                    desc: t("Open Telegram and start a conversation with our bot. The AI will greet you and explain the process."),
                  },
                  {
                    icon: "📋",
                    title: t("Complete your profile"),
                    desc: t("Provide your basic information: name, birth date, and preferences. The agent guides you naturally."),
                  },
                  {
                    icon: "🎤",
                    title: t("Take your voice interview"),
                    desc: t("Once registered, access your portal to take a real-time AI-powered voice assessment for your desired position."),
                  },
                ].map((step, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-4 p-4 rounded-xl bg-white/70 dark:bg-zinc-900/50 border border-zinc-200/60 dark:border-zinc-800/60 backdrop-blur-sm"
                  >
                    <span className="text-2xl shrink-0 mt-0.5">{step.icon}</span>
                    <div>
                      <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mb-0.5">
                        {step.title}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Sections: Candidates & Recruiters ── */}
        <section className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white mb-2">
              {t("Learn more about the platform")}
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
              {t("Whether you're looking for a job or the right talent, we have a solution for you.")}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Candidates card */}
            <Link
              href="/candidatos"
              id="section-link-candidates"
              className="group relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-gradient-to-br from-brand-50 to-white dark:from-brand-950/30 dark:to-zinc-900 p-8 hover:border-brand-300 dark:hover:border-brand-700 hover:shadow-xl hover:shadow-brand-500/10 transition-all"
            >
              <div className="absolute top-0 right-0 w-40 h-40 bg-brand-400/5 rounded-full blur-3xl -z-0 group-hover:bg-brand-400/10 transition-all" />
              <div className="relative z-10">
                <span className="text-4xl mb-4 block">🙋</span>
                <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-100 mb-2 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                  {t("For Candidates")}
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed mb-5">
                  {t(
                    "Discover how to register, complete your profile via our AI chat agent, and ace your voice interview to stand out from the crowd.",
                  )}
                </p>
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-600 dark:text-brand-400 group-hover:gap-2.5 transition-all">
                  {t("Learn more")}
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                  </svg>
                </span>
              </div>
            </Link>

            {/* Recruiters card */}
            <Link
              href="/reclutadores"
              id="section-link-recruiters"
              className="group relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-gradient-to-br from-violet-50 to-white dark:from-violet-950/30 dark:to-zinc-900 p-8 hover:border-violet-300 dark:hover:border-violet-700 hover:shadow-xl hover:shadow-violet-500/10 transition-all"
            >
              <div className="absolute top-0 right-0 w-40 h-40 bg-violet-400/5 rounded-full blur-3xl -z-0 group-hover:bg-violet-400/10 transition-all" />
              <div className="relative z-10">
                <span className="text-4xl mb-4 block">🏢</span>
                <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-100 mb-2 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                  {t("For Recruiters")}
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed mb-5">
                  {t(
                    "See how our AI platform automates first-round interviews, evaluates candidates with precision, and delivers detailed reports to your team.",
                  )}
                </p>
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-violet-600 dark:text-violet-400 group-hover:gap-2.5 transition-all">
                  {t("Learn more")}
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                  </svg>
                </span>
              </div>
            </Link>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
}

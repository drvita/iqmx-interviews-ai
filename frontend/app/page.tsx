import Image from "next/image";
import Link from "next/link";
import { getPublicJobProfilesAction, PublicJobProfileResponse } from "@/app/admin/profiles/actions";
import Footer from "@/components/Footer";
import { getTranslator } from "@/lib/i18n";
import JobCarousel from "@/components/JobCarousel";
import { getTelegramBotUrl } from "@/lib/config";

export const revalidate = 0;

export default async function JobBoardPage() {
  const { t } = await getTranslator();
  const telegramUrl = getTelegramBotUrl();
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
    <div className="bg-[#FAF9F6] text-[#1C1917] min-h-screen flex flex-col font-sans">
      {/* ── Hero Section (Flat HR SaaS, Zero Gradients) ── */}
      <section className="relative py-12 sm:py-20 border-b border-[#E7E5E4] bg-[#FAF9F6]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Column */}
            <div className="lg:col-span-6 text-center lg:text-left flex flex-col items-center lg:items-start">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#F0FDFA] border border-[#0F766E]/20 text-[#0F766E] mb-5 sm:mb-6 select-none">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E]" />
                {t("AI-Driven Recruiting Platform")}
              </span>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#1C1917] leading-tight">
                {t("Find Your Next Career Move")}
              </h1>
              <p className="text-stone-600 text-sm sm:text-base md:text-lg mt-4 max-w-xl leading-relaxed px-2 sm:px-0">
                {t(
                  "Apply today and experience our premium interactive voice assessment. Show your true potential through real-time conversations.",
                )}
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <Link
                  href="/auth/create"
                  className="h-11 px-6 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold flex items-center justify-center transition-colors"
                >
                  {t("Get Started")}
                </Link>
                <a
                  href="#vacantes"
                  className="h-11 px-6 rounded-xl bg-white border border-[#E7E5E4] hover:bg-stone-50 text-[#1C1917] text-sm font-semibold flex items-center justify-center transition-colors"
                >
                  {t("Explore Vacancies")}
                </a>
              </div>
            </div>

            {/* Right Column: Hero image */}
            <div className="lg:col-span-6 flex justify-center w-full mt-6 lg:mt-0">
              <div className="relative w-full max-w-[420px] aspect-square rounded-2xl overflow-hidden border border-[#E7E5E4] shadow-sm bg-white">
                <Image
                  src="/welcoming_avatar.png"
                  alt="TalentFlow AI Welcoming Assistant"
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
        <section id="vacantes" className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-center justify-between mb-8 pb-4 border-b border-[#E7E5E4]">
            <div>
              <h2 className="text-xl font-bold text-[#1C1917]">
                {t("Open Vacancies")}
              </h2>
              <p className="text-xs text-stone-500">
                {t("Explore active vacancies currently hiring")}
              </p>
            </div>
            <span className="text-xs text-stone-500 font-medium">
              {jobs.length} {t("Positions Available")}
            </span>
          </div>

          {errorMsg ? (
            <div className="p-4 rounded-xl bg-[#FFF7ED] border border-[#C2410C]/20 text-[#C2410C] text-sm font-semibold text-center max-w-lg mx-auto py-8">
              {errorMsg}
            </div>
          ) : (
            <JobCarousel jobs={jobs} />
          )}
        </section>

        {/* ── Telegram CTA (Solid Surface, Zero Gradients) ── */}
        <section className="border-y border-[#E7E5E4] bg-white py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
              {/* Text */}
              <div>
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold bg-[#FFF7ED] border border-[#C2410C]/20 text-[#C2410C] mb-5 select-none uppercase tracking-wider">
                  Telegram
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#1C1917] leading-tight mb-4">
                  {t("Register via our Telegram bot")}
                </h2>
                <p className="text-sm sm:text-base text-stone-600 leading-relaxed max-w-lg mb-6">
                  {t(
                    "Start your registration process directly from Telegram. Our AI agent will guide you step by step to complete your profile and apply to open vacancies — no app download needed.",
                  )}
                </p>
                <a
                  href={telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  id="cta-telegram-register"
                  className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-sm transition-colors"
                >
                  {t("Start on Telegram")}
                </a>
              </div>

              {/* Steps */}
              <div className="flex flex-col gap-4">
                {[
                  {
                    icon: "01",
                    title: t("Chat with our AI agent"),
                    desc: t("Open Telegram and start a conversation with our bot. The AI will greet you and explain the process."),
                  },
                  {
                    icon: "02",
                    title: t("Complete your profile"),
                    desc: t("Provide your basic information: name, birth date, and preferences. The agent guides you naturally."),
                  },
                  {
                    icon: "03",
                    title: t("Take your voice interview"),
                    desc: t("Once registered, access your portal to take a real-time AI-powered voice assessment for your desired position."),
                  },
                ].map((step) => (
                  <div
                    key={step.icon}
                    className="flex items-start gap-4 p-4 rounded-xl bg-[#FAF9F6] border border-[#E7E5E4]"
                  >
                    <span className="w-8 h-8 rounded-lg bg-[#0F766E] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {step.icon}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#1C1917] mb-0.5">
                        {step.title}
                      </p>
                      <p className="text-xs text-stone-600 leading-relaxed">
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
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1C1917] mb-2">
              {t("Learn more about the platform")}
            </h2>
            <p className="text-sm text-stone-500 max-w-md mx-auto">
              {t("Whether you're looking for a job or the right talent, we have a solution for you.")}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Candidates card */}
            <Link
              href="/candidatos"
              id="section-link-candidates"
              className="group rounded-2xl border border-[#E7E5E4] bg-white p-8 hover:border-[#0F766E] transition-colors"
            >
              <span className="inline-flex px-2.5 py-1 rounded-full bg-[#F0FDFA] text-[#0F766E] text-[11px] font-semibold mb-4">
                {t("Candidates")}
              </span>
              <h3 className="text-xl font-bold text-[#1C1917] mb-2 group-hover:text-[#0F766E] transition-colors">
                {t("For Candidates")}
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed mb-5">
                {t(
                  "Discover how to register, complete your profile via our AI chat agent, and ace your voice interview to stand out from the crowd.",
                )}
              </p>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E]">
                {t("Learn more")} →
              </span>
            </Link>

            {/* Recruiters card */}
            <Link
              href="/reclutadores"
              id="section-link-recruiters"
              className="group rounded-2xl border border-[#E7E5E4] bg-white p-8 hover:border-[#C2410C] transition-colors"
            >
              <span className="inline-flex px-2.5 py-1 rounded-full bg-[#FFF7ED] text-[#C2410C] text-[11px] font-semibold mb-4">
                {t("Recruiters")}
              </span>
              <h3 className="text-xl font-bold text-[#1C1917] mb-2 group-hover:text-[#C2410C] transition-colors">
                {t("For Recruiters")}
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed mb-5">
                {t(
                  "See how our AI platform automates first-round interviews, evaluates candidates with precision, and delivers detailed reports to your team.",
                )}
              </p>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C2410C]">
                {t("Learn more")} →
              </span>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

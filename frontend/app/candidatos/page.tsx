import type { Metadata } from "next";
import Link from "next/link";
import { getTranslator } from "@/lib/i18n";
import Footer from "@/components/Footer";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return {
    title: t("Find Your Ideal Job with Artificial Intelligence | Interviewer AI"),
    description: t("Upload your CV, automatically match with job openings, and practice with interactive voice interviews powered by AI."),
  };
}

export const revalidate = 3600; // Cache for 1 hour

export default async function CandidatesLandingPage() {
  const { t } = await getTranslator();

  return (
    <div className="bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 min-h-screen flex flex-col font-sans transition-colors overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative py-20 lg:py-28 border-b border-zinc-200 dark:border-zinc-900 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-brand-100/30 via-zinc-50 to-zinc-50 dark:from-brand-950/20 dark:via-zinc-950 dark:to-zinc-950">
        
        {/* Glow Effects */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[300px] sm:w-[600px] h-[200px] sm:h-[300px] bg-gradient-to-b from-brand-500/10 to-transparent blur-3xl -z-10" />
        <div className="absolute top-20 right-1/4 w-[250px] sm:w-[400px] h-[150px] sm:h-[200px] bg-gradient-to-b from-cyan-500/5 to-transparent blur-3xl -z-10 animate-pulse" />

        <div className="max-w-5xl mx-auto px-4 text-center">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] sm:text-[11px] font-bold uppercase tracking-wider bg-brand-100/60 dark:bg-brand-950/40 border border-brand-200/50 dark:border-brand-900/50 text-brand-700 dark:text-brand-400 mb-6 select-none shadow-sm">
            🚀 {t("Portal for Candidates")}
          </span>
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-zinc-900 dark:text-white leading-tight max-w-4xl mx-auto">
            {t("Find Your Next Career Move with AI")}
          </h1>
          <p className="text-zinc-550 dark:text-zinc-400 text-sm sm:text-lg md:text-xl mt-6 max-w-3xl mx-auto leading-relaxed">
            {t("Upload your CV, match with active job vacancies, and perform interactive voice and video assessments in real-time.")}
          </p>

          {/* CTA Group */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="https://t.me/iqissAdminBot"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary w-full sm:w-auto h-12 px-6 flex items-center justify-center gap-2.5 rounded-xl shadow-lg shadow-brand-650/20 text-sm font-bold active:scale-[0.98] transition-transform select-none"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.2-.01-.1.02-1.62 1.03-4.57 3.03-.43.3-.82.45-1.17.44-.39-.01-1.14-.22-1.7-.4-.69-.22-1.24-.34-1.19-.72.03-.2.28-.4.76-.6 2.97-1.29 4.96-2.14 5.97-2.55 2.85-1.18 3.44-1.38 3.83-1.39.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.13 0 .19z" />
              </svg>
              {t("Register via Telegram Bot")}
            </a>
            <Link
              href="/auth/create?role=Candidate"
              className="btn-secondary w-full sm:w-auto h-12 px-6 flex items-center justify-center rounded-xl font-bold text-sm shadow-sm select-none"
            >
              {t("Register via Web")}
            </Link>
          </div>
          
          <p className="text-[11px] text-zinc-500 dark:text-zinc-500 mt-4 font-medium select-none">
            🟢 {t("WhatsApp bot integration coming soon")}
          </p>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 sm:py-24 bg-white dark:bg-zinc-900/30 transition-colors">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white">
              {t("How AI Helps You Find Your Perfect Match")}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 mt-3">
              {t("Say goodbye to endless applications. Our system evaluates compatibility and prepares you for success.")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Card 1: CV Match */}
            <div className="panel p-8 hover:border-brand-500/20 dark:hover:border-brand-500/20 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
              <div className="space-y-4">
                <span className="flex items-center justify-center w-12 h-12 rounded-xl bg-brand-100/80 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 text-xl shadow-sm">
                  📄
                </span>
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  {t("Smart CV Match Analysis")}
                </h3>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  {t("AI analyzes your resume in depth, comparing technical skills and experience with active jobs to find your perfect fit.")}
                </p>
              </div>
            </div>

            {/* Card 2: Voice Interview */}
            <div className="panel p-8 hover:border-brand-500/20 dark:hover:border-brand-500/20 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
              <div className="space-y-4">
                <span className="flex items-center justify-center w-12 h-12 rounded-xl bg-brand-100/80 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 text-xl shadow-sm">
                  🎙️
                </span>
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  {t("AI Voice & Video Interviews")}
                </h3>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  {t("Take mock interviews in an interactive real-time voice and video interface. Demonstrate your communication skills directly.")}
                </p>
              </div>
            </div>

            {/* Card 3: Direct Feedback */}
            <div className="panel p-8 hover:border-brand-500/20 dark:hover:border-brand-500/20 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
              <div className="space-y-4">
                <span className="flex items-center justify-center w-12 h-12 rounded-xl bg-brand-100/80 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 text-xl shadow-sm">
                  ⚡
                </span>
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  {t("Empowerment & Feedback")}
                </h3>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  {t("Receive an instant compatibility score and objective feedback to understand your strengths and improvement areas.")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section className="py-16 sm:py-24 border-t border-zinc-200 dark:border-zinc-900 bg-zinc-50/50 dark:bg-zinc-950/20 transition-colors">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white">
              {t("How it works for Candidates")}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 mt-3">
              {t("Four simple steps to connect with your next professional opportunity.")}
            </p>
          </div>

          <div className="relative border-l border-zinc-250 dark:border-zinc-800 ml-4 sm:ml-6 space-y-12">
            {/* Step 1 */}
            <div className="relative pl-8 sm:pl-10">
              <div className="absolute left-[-13px] sm:left-[-17px] top-1.5 flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-brand-600 text-white font-extrabold text-[10px] sm:text-xs shadow-md">
                1
              </div>
              <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white">
                {t("Step 1: Start the Telegram Bot")}
              </h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-2xl">
                {t("Click our link to open the IQISS Admin Bot in Telegram and start the conversation.")}
              </p>
            </div>

            {/* Step 2 */}
            <div className="relative pl-8 sm:pl-10">
              <div className="absolute left-[-13px] sm:left-[-17px] top-1.5 flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-brand-600 text-white font-extrabold text-[10px] sm:text-xs shadow-md">
                2
              </div>
              <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white">
                {t("Step 2: Upload Your Resume (PDF)")}
              </h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-2xl">
                {t("Send your resume in PDF format directly in the chat. The bot's AI will parse it and extract your core skills.")}
              </p>
            </div>

            {/* Step 3 */}
            <div className="relative pl-8 sm:pl-10">
              <div className="absolute left-[-13px] sm:left-[-17px] top-1.5 flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-brand-600 text-white font-extrabold text-[10px] sm:text-xs shadow-md">
                3
              </div>
              <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white">
                {t("Step 3: Get Recommended Jobs")}
              </h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-2xl">
                {t("The bot will compare your CV with our active vacancies and suggest options with the highest match scores.")}
              </p>
            </div>

            {/* Step 4 */}
            <div className="relative pl-8 sm:pl-10">
              <div className="absolute left-[-13px] sm:left-[-17px] top-1.5 flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-brand-600 text-white font-extrabold text-[10px] sm:text-xs shadow-md">
                4
              </div>
              <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white">
                {t("Step 4: Take the Voice Assessment")}
              </h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-2xl">
                {t("Follow the link generated by the bot to enter the virtual lobby and complete your voice interview with the AI interviewer.")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 sm:py-24 bg-white dark:bg-zinc-900/30 transition-colors">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white">
              {t("Frequently Asked Questions")}
            </h2>
          </div>

          <div className="space-y-4">
            <details className="group panel p-5 transition-all duration-300 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between cursor-pointer select-none">
                <h3 className="text-xs sm:text-sm font-bold text-zinc-850 dark:text-zinc-100">
                  {t("Does it have any cost for candidates?")}
                </h3>
                <span className="ml-1.5 shrink-0 rounded-full bg-zinc-100 dark:bg-zinc-800 p-1.5 text-zinc-550 dark:text-zinc-400 group-open:rotate-185 transition-transform">
                  ▼
                </span>
              </summary>
              <p className="mt-3 text-xs text-zinc-500 leading-relaxed border-t border-zinc-100 dark:border-zinc-800/80 pt-3">
                {t("No, the platform is completely free for all candidates applying and taking their assessments.")}
              </p>
            </details>

            <details className="group panel p-5 transition-all duration-300 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between cursor-pointer select-none">
                <h3 className="text-xs sm:text-sm font-bold text-zinc-850 dark:text-zinc-100">
                  {t("How does the Telegram bot work?")}
                </h3>
                <span className="ml-1.5 shrink-0 rounded-full bg-zinc-100 dark:bg-zinc-800 p-1.5 text-zinc-550 dark:text-zinc-400 group-open:rotate-185 transition-transform">
                  ▼
                </span>
              </summary>
              <p className="mt-3 text-xs text-zinc-500 leading-relaxed border-t border-zinc-100 dark:border-zinc-800/80 pt-3">
                {t("The Telegram bot acts as your personal assistant, allowing you to upload your CV, explore positions, and receive status updates.")}
              </p>
            </details>

            <details className="group panel p-5 transition-all duration-300 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between cursor-pointer select-none">
                <h3 className="text-xs sm:text-sm font-bold text-zinc-850 dark:text-zinc-100">
                  {t("What kind of questions does the AI interviewer ask?")}
                </h3>
                <span className="ml-1.5 shrink-0 rounded-full bg-zinc-100 dark:bg-zinc-800 p-1.5 text-zinc-550 dark:text-zinc-400 group-open:rotate-185 transition-transform">
                  ▼
                </span>
              </summary>
              <p className="mt-3 text-xs text-zinc-500 leading-relaxed border-t border-zinc-100 dark:border-zinc-800/80 pt-3">
                {t("The AI adapts questions based on the job requirements and your resume, evaluating both technical expertise and soft skills.")}
              </p>
            </details>
          </div>
        </div>
      </section>

      {/* CTA Final Section */}
      <section className="py-16 sm:py-20 border-t border-zinc-200 dark:border-zinc-900 bg-gradient-to-br from-brand-100/10 via-transparent to-brand-100/5 dark:from-brand-950/10 dark:via-transparent dark:to-transparent">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-6">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white">
            {t("Ready to boost your job applications?")}
          </h2>
          <p className="text-xs sm:text-base text-zinc-550 dark:text-zinc-400 max-w-xl mx-auto leading-relaxed">
            {t("Take control of your applications. Experience the convenience of interacting with a professional virtual assistant directly in your pocket.")}
          </p>
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href="https://t.me/iqissAdminBot"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary w-full sm:w-auto h-12 px-6 flex items-center justify-center gap-2 rounded-xl text-sm font-bold shadow-md select-none"
            >
              🚀 {t("Start in Telegram")}
            </a>
            <Link
              href="/auth/create?role=Candidate"
              className="btn-secondary w-full sm:w-auto h-12 px-6 flex items-center justify-center rounded-xl text-sm font-bold shadow-sm select-none"
            >
              {t("Register via Web")}
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

import type { Metadata } from "next";
import { getTranslator } from "@/lib/i18n";
import Footer from "@/components/Footer";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return {
    title: t("Terms & Conditions"),
    description: t("Terms and conditions for using the interviewAI recruitment platform."),
  };
}

export const revalidate = 3600; // Cache for 1 hour

export default async function TermsPage() {
  const { t } = await getTranslator();

  return (
    <div className="bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 min-h-screen flex flex-col font-sans transition-colors">
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-16">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8 sm:p-12 shadow-sm transition-colors">
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white mb-6">
            {t("Terms & Conditions")}
          </h1>
          <div className="prose dark:prose-invert max-w-none text-zinc-650 dark:text-zinc-300 space-y-6 text-sm sm:text-base leading-relaxed">
            <p>
              {t("Welcome to interviewAI. These terms and conditions outline the rules and regulations for the use of our recruitment platform.")}
            </p>
            <p>
              {t("By accessing this website, we assume you accept these terms and conditions in full. Do not continue to use interviewAI if you do not agree to all of the terms and conditions stated on this page.")}
            </p>
            
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-8 mb-4">
              {t("1. Use of the Platform")}
            </h2>
            <p>
              {t("This platform is designed to conduct job evaluations and automated interviews using Artificial Intelligence. You agree to use the platform only for legitimate job application or recruitment purposes.")}
            </p>
            <p>
              {t("You must not use this website in any way that causes, or may cause, damage to the website or impairment of the availability or accessibility of interviewAI.")}
            </p>

            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-8 mb-4">
              {t("2. Audio and Video Recording")}
            </h2>
            <p>
              {t("During your AI evaluation, the platform will request access to record your camera and microphone. These recordings are used solely to assess your profile for the applied job vacancy.")}
            </p>

            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-8 mb-4">
              {t("3. Account Security")}
            </h2>
            <p>
              {t("If you create a candidate or recruiter account, you are responsible for maintaining the confidentiality of your credentials and restrict access to your account.")}
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

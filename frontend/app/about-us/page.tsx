import type { Metadata } from "next";
import { getTranslator } from "@/lib/i18n";
import Footer from "@/components/Footer";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return {
    title: t("About Us"),
    description: t("Learn more about interviewAI, an intelligent recruitment platform powered by artificial intelligence and owned by IQISSMexico."),
  };
}

export const revalidate = 3600; // Cache for 1 hour

export default async function AboutUsPage() {
  const { t } = await getTranslator();

  return (
    <div className="bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 min-h-screen flex flex-col font-sans transition-colors">
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-16">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8 sm:p-12 shadow-sm transition-colors">
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white mb-6">
            {t("About Us")}
          </h1>
          <div className="prose dark:prose-invert max-w-none text-zinc-650 dark:text-zinc-300 space-y-6 text-sm sm:text-base leading-relaxed">
            <p>
              {t("interviewAI is an intelligent recruitment platform powered by artificial intelligence. We dedicate ourselves to simplifying and optimizing hiring processes, allowing candidates to show their true potential through interactive voice and video assessments.")}
            </p>
            <div className="p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/50 dark:border-indigo-900/50 text-indigo-900 dark:text-indigo-300">
              <p className="font-semibold mb-1">
                {t("Corporate Relationship:")}
              </p>
              <p>
                {t("The interviewAI platform and all its services are operated, developed, and owned by IQISSMexico.")}
              </p>
            </div>
            <div>
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-8 mb-4">
                {t("Physical Address")}
              </h2>
              <p>
                {t("Currently, we operate as a fully remote team. We do not have a physical office or public service address.")}
              </p>
            </div>
            <div>
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-8 mb-4">
                {t("Contact Info")}
              </h2>
              <p>
                {t("If you have any questions, comments, or need technical support, you can contact us directly via WhatsApp:")}
              </p>
              <p className="font-mono font-bold text-indigo-600 dark:text-indigo-400 mt-2 text-lg">
                +52 314 156 0219
              </p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

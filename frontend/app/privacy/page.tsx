import type { Metadata } from "next";
import { getTranslator } from "@/lib/i18n";
import Footer from "@/components/Footer";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return {
    title: t("Privacy Policy"),
    description: t("Privacy policy and protection of personal data in compliance with the Mexican Federal Law on Protection of Personal Data."),
  };
}

export const revalidate = 3600; // Cache for 1 hour

export default async function PrivacyPage() {
  const { t } = await getTranslator();

  return (
    <div className="bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 min-h-screen flex flex-col font-sans transition-colors">
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-16">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8 sm:p-12 shadow-sm transition-colors">
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white mb-6">
            {t("Privacy Policy")}
          </h1>
          <div className="prose dark:prose-invert max-w-none text-zinc-650 dark:text-zinc-300 space-y-6 text-sm sm:text-base leading-relaxed">
            <p>
              {t("In compliance with the Mexican Federal Law on Protection of Personal Data Held by Private Parties, IQISSMexico operates interviewAI protecting the privacy of your personal data.")}
            </p>
            
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-8 mb-4">
              {t("1. Data Controller")}
            </h2>
            <p>
              {t("IQISSMexico is responsible for the collection, treatment, and protection of the personal data you share on this platform.")}
            </p>

            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-8 mb-4">
              {t("2. Collected Information")}
            </h2>
            <p>
              {t("We collect registration data (full name, email, phone number), profile details (birth date, gender), uploaded CV documents, and audio/video recordings generated during the evaluation process.")}
            </p>

            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-8 mb-4">
              {t("3. Purpose of Processing")}
            </h2>
            <p>
              {t("Your personal data and recordings are processed exclusively for the purpose of analyzing your professional compatibility with vacancy profiles, managing recruitment invitations, and calculating automated AI evaluations.")}
            </p>

            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-8 mb-4">
              {t("4. ARCO Rights")}
            </h2>
            <p>
              {t("You have the right to Access, Rectify, Cancel, or Oppose (ARCO) the processing of your data by contacting us via our official support channel.")}
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

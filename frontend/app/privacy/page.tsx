import type { Metadata } from "next";
import { getTranslator } from "@/lib/i18n";
import Footer from "@/components/Footer";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return {
    title: t("Privacy Policy"),
    description: t("Privacy policy and protection of personal data for TalentFlow AI."),
  };
}

export const revalidate = 3600;

export default async function PrivacyPage() {
  const { t } = await getTranslator();

  return (
    <div className="bg-[#FAF9F6] text-[#1C1917] min-h-screen flex flex-col font-sans">
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-16">
        <div className="bg-white border border-[#E7E5E4] rounded-2xl p-8 sm:p-12 shadow-sm">
          <h1 className="text-3xl font-bold tracking-tight text-[#1C1917] mb-6">
            {t("Privacy Policy")}
          </h1>
          <div className="max-w-none text-stone-600 space-y-6 text-sm sm:text-base leading-relaxed">
            <p>
              {t("TalentFlow AI protects the privacy and confidentiality of personal data processed during recruiting and interview workflows.")}
            </p>

            <h2 className="text-xl font-bold text-[#1C1917] mt-8 mb-4">
              {t("1. Data Controller")}
            </h2>
            <p>
              {t("The deploying organization is responsible for the collection, treatment, and protection of personal data shared on this platform.")}
            </p>

            <h2 className="text-xl font-bold text-[#1C1917] mt-8 mb-4">
              {t("2. Collected Information")}
            </h2>
            <p>
              {t("We collect registration data (full name, email, phone number), profile details (birth date, gender), uploaded CV documents, and audio/video recordings generated during the evaluation process.")}
            </p>

            <h2 className="text-xl font-bold text-[#1C1917] mt-8 mb-4">
              {t("3. Purpose of Processing")}
            </h2>
            <p>
              {t("Your personal data and recordings are processed exclusively for analyzing professional compatibility with vacancy profiles, managing recruitment invitations, and calculating automated AI evaluations.")}
            </p>

            <h2 className="text-xl font-bold text-[#1C1917] mt-8 mb-4">
              {t("4. Data Rights")}
            </h2>
            <p>
              {t("You have the right to access, rectify, cancel, or oppose the processing of your data by contacting the administrator of your TalentFlow AI instance.")}
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

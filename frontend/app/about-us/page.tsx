import type { Metadata } from "next";
import { getTranslator } from "@/lib/i18n";
import Footer from "@/components/Footer";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return {
    title: t("About Us"),
    description: t("Learn more about TalentFlow AI, an intelligent recruitment platform powered by artificial intelligence."),
  };
}

export const revalidate = 3600;

export default async function AboutUsPage() {
  const { t } = await getTranslator();

  return (
    <div className="bg-[#FAF9F6] text-[#1C1917] min-h-screen flex flex-col font-sans">
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-16">
        <div className="bg-white border border-[#E7E5E4] rounded-2xl p-8 sm:p-12 shadow-sm">
          <h1 className="text-3xl font-bold tracking-tight text-[#1C1917] mb-6">
            {t("About Us")}
          </h1>
          <div className="max-w-none text-stone-600 space-y-6 text-sm sm:text-base leading-relaxed">
            <p>
              {t("TalentFlow AI is an intelligent recruitment platform powered by artificial intelligence. We dedicate ourselves to simplifying and optimizing hiring processes, allowing candidates to show their true potential through interactive voice and video assessments.")}
            </p>
            <div className="p-4 rounded-xl bg-[#F0FDFA] border border-[#0F766E]/20 text-[#0F766E]">
              <p className="font-semibold mb-1">
                {t("Open-Source Architecture:")}
              </p>
              <p>
                {t("TalentFlow AI is released under the Apache License 2.0 and built with a service-based architecture.")}
              </p>
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#1C1917] mt-8 mb-4">
                {t("Contact")}
              </h2>
              <p>
                {t("Configure your organization contact details via environment variables when deploying TalentFlow AI.")}
              </p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

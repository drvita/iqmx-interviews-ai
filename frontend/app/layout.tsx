import type { Metadata } from "next";
import { DM_Sans, Inter } from "next/font/google";
import { getCurrentUserAction } from "@/app/auth/actions";
import Navbar from "@/components/Navbar";
import { getLanguage, getTranslator } from "@/lib/i18n";
import { LanguageProvider } from "@/context/LanguageContext";
import es from "@/dictionaries/es.json";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return {
    title: {
      default: t("TalentFlow AI | AI-Driven Job Interview Platform"),
      template: `%s | TalentFlow AI`,
    },
    description: t("Apply to active vacancies and experience our interactive voice assessments. Show your potential in real-time interviews evaluated by AI."),
    keywords: [
      t("AI interviews"),
      t("job assessments"),
      t("voice recruitment"),
      t("recruiting platform"),
      t("interactive voice interview"),
      "TalentFlow AI",
    ],
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
    alternates: {
      canonical: "/",
    },
    openGraph: {
      title: t("TalentFlow AI | AI-Driven Job Interview Platform"),
      description: t("Apply to active vacancies and experience our interactive voice assessments. Show your potential in real-time interviews evaluated by AI."),
      url: "/",
      siteName: "TalentFlow AI",
      locale: "es_MX",
      type: "website",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const currentUser = await getCurrentUserAction();
  let lang = await getLanguage();

  if (currentUser?.profile?.preferred_language) {
    lang = currentUser.profile.preferred_language;
  }

  const dictionary = lang === "es" ? es : {};

  return (
    <html
      lang={lang}
      className={`${dmSans.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FAF9F6] text-[#1C1917] font-sans">
        <LanguageProvider initialLang={lang} dictionary={dictionary}>
          <Navbar initialUser={currentUser} />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}

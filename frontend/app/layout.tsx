import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { getCurrentUserAction, getUserProfileAction } from "@/app/auth/actions";
import Navbar from "@/components/Navbar";
import { getLanguage, getTranslator } from "@/lib/i18n";
import { LanguageProvider } from "@/context/LanguageContext";
import es from "@/dictionaries/es.json";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return {
    title: {
      default: t("Interviewer AI | AI-Driven Job Interview Platform"),
      template: `%s | ${t("Interviewer AI")}`,
    },
    description: t("Apply to active vacancies and experience our interactive voice assessments. Show your potential in real-time interviews evaluated by AI."),
    keywords: [
      t("AI interviews"),
      t("job assessments"),
      t("voice recruitment"),
      t("recruiting platform"),
      t("interactive voice interview"),
      t("IQISSMexico")
    ],
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://interview.iqissmexico.com"),
    alternates: {
      canonical: "/",
    },
    openGraph: {
      title: t("Interviewer AI | AI-Driven Job Interview Platform"),
      description: t("Apply to active vacancies and experience our interactive voice assessments. Show your potential in real-time interviews evaluated by AI."),
      url: "/",
      siteName: t("Interviewer AI"),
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

  if (currentUser) {
    try {
      const profile = await getUserProfileAction();
      if (profile?.preferred_language) {
        lang = profile.preferred_language;
      }
    } catch (err) {
      console.error("Failed to load user profile in layout:", err);
    }
  }

  const dictionary = lang === "es" ? es : {};

  return (
    <html
      lang={lang}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <LanguageProvider initialLang={lang} dictionary={dictionary}>
          <Navbar initialUser={currentUser} />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}


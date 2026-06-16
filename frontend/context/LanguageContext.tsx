"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { setLanguageCookieAction } from "@/app/auth/actions";

interface LanguageContextProps {
  lang: string;
  setLang: (lang: string) => Promise<void>;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextProps>({
  lang: "en",
  setLang: async () => {},
  t: (key) => key,
});

export function LanguageProvider({
  children,
  initialLang,
  dictionary,
}: {
  children: React.ReactNode;
  initialLang: string;
  dictionary: Record<string, string>;
}) {
  const [lang, setLangState] = useState(initialLang);
  const router = useRouter();

  // Sync state and cookie when initialLang changes (e.g. on user login or profile save)
  useEffect(() => {
    // Defer setState to avoid synchronous state update inside an effect
    const timer = setTimeout(() => {
      setLangState((prev) => (prev !== initialLang ? initialLang : prev));
    }, 0);
    document.cookie = `lang=${initialLang}; path=/; max-age=31536000; SameSite=Lax`;
    return () => clearTimeout(timer);
  }, [initialLang]);

  const setLang = async (newLang: string) => {
    setLangState(newLang);

    // 1. Save language in a client cookie for subsequent client references
    document.cookie = `lang=${newLang}; path=/; max-age=31536000; SameSite=Lax`;

    // 2. Call server action to set the cookie on the server side and await it
    try {
      await setLanguageCookieAction(newLang);
    } catch (err) {
      console.error("Failed to set language cookie on server:", err);
    }

    // 3. Refresh the current route to fetch new server-rendered HTML with the updated cookie
    router.refresh();
  };

  const t = (key: string): string => {
    if (lang === "es") {
      return dictionary[key] || key;
    }
    return key;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  return useContext(LanguageContext);
}

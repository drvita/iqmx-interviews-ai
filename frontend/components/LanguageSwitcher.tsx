"use client";

import React from "react";
import { useTranslation } from "@/context/LanguageContext";

export default function LanguageSwitcher() {
  const { lang, setLang } = useTranslation();

  const languages = [
    { code: "en", label: "EN", flag: "🇺🇸" },
    { code: "es", label: "ES", flag: "🇲🇽" },
  ];

  return (
    <div className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-900/80 p-1 rounded-xl border border-zinc-200/50 dark:border-zinc-800/50">
      {languages.map((language) => {
        const isActive = lang === language.code;
        return (
          <button
            key={language.code}
            type="button"
            onClick={() => setLang(language.code)}
            className={`flex items-center justify-center gap-1.5 px-3 py-1.5 min-w-[60px] rounded-lg text-xs font-bold transition-all cursor-pointer select-none focus:outline-none touch-manipulation ${
              isActive
                ? "bg-white dark:bg-zinc-850 text-zinc-900 dark:text-zinc-100 shadow-sm"
                : "text-zinc-400 dark:text-zinc-550 hover:text-zinc-900 dark:hover:text-zinc-300"
            }`}
          >
            <span className="text-sm leading-none">{language.flag}</span>
            <span>{language.label}</span>
          </button>
        );
      })}
    </div>
  );
}

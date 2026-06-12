"use client";

import React from "react";
import Link from "next/link";
import { useTranslation } from "@/context/LanguageContext";
import LanguageSwitcher from "./LanguageSwitcher";

export default function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="border-t border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-950 py-8 mt-12 transition-colors relative z-10 [transform:translate3d(0,0,0)]">
      <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-455 dark:text-zinc-500">
        <div>
          &copy; 2026 {t("AI Interviewer Platform. All rights reserved.")}
        </div>
        
        {/* Navigation links & Language Switcher */}
        <div className="flex items-center gap-4 flex-wrap">
          <Link
            href="/about-us"
            className="hover:text-zinc-900 dark:hover:text-zinc-400 transition-colors"
          >
            {t("About Us")}
          </Link>
          <span className="text-zinc-300 dark:text-zinc-800">&bull;</span>
          <Link
            href="/terms"
            className="hover:text-zinc-900 dark:hover:text-zinc-400 transition-colors"
          >
            {t("Terms & Conditions")}
          </Link>
          <span className="text-zinc-300 dark:text-zinc-800">&bull;</span>
          <Link
            href="/privacy"
            className="hover:text-zinc-900 dark:hover:text-zinc-400 transition-colors"
          >
            {t("Privacy Policy")}
          </Link>
          <span className="text-zinc-300 dark:text-zinc-800">&bull;</span>
          
          <LanguageSwitcher />
        </div>
      </div>
    </footer>
  );
}

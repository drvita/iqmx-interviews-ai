import React from "react";
import { getTranslator } from "@/lib/i18n";
import { validateTokenAndRedirect } from "@/app/auth/actions";

export default async function RootNotFound() {
  const { t } = await getTranslator();

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 font-sans text-zinc-900 dark:text-zinc-50 transition-colors flex flex-col">
      {/* Main Content Area */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="admin-panel max-w-md w-full text-center flex flex-col items-center justify-center p-8 space-y-6">
          {/* Visual illustration / icon */}
          <div className="w-16 h-16 bg-zinc-100 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700/50 rounded-2xl flex items-center justify-center shadow-inner">
            <svg
              className="w-8 h-8 text-zinc-400 dark:text-zinc-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
              />
            </svg>
          </div>

          {/* Heading */}
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">
              {t("Page Not Found")}
            </h2>
            <p className="text-xs text-zinc-550 dark:text-zinc-400 max-w-xs mx-auto leading-relaxed">
              {t("The page you are looking for does not exist, has been moved, or you might not have permission to view it.")}
            </p>
          </div>

          {/* Action Form for Token Validation & Redirection */}
          <form action={validateTokenAndRedirect} className="w-full pt-2">
            <button type="submit" className="admin-btn-primary w-full">
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
                />
              </svg>
              <span>{t("Back to Portal")}</span>
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

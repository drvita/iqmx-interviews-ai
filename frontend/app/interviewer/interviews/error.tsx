"use client";

import React, { useEffect } from "react";
import { useTranslation } from "@/context/LanguageContext";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useTranslation();

  useEffect(() => {
    console.error("Interviews page error:", error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] p-6 text-center space-y-4">
      <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/20 text-rose-500 dark:text-rose-400 flex items-center justify-center text-3xl">
        ⚠️
      </div>
      <div className="space-y-2 max-w-md">
        <h3 className="text-xl font-bold text-zinc-900 dark:text-white">
          {t("Failed to load interviews")}
        </h3>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {error.message || t("An error occurred while loading this section.")}
        </p>
      </div>
      <button
        onClick={() => reset()}
        className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-sm font-medium transition-colors cursor-pointer"
      >
        {t("Try Again")}
      </button>
    </div>
  );
}

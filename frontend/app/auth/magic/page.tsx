"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { magicLoginAction } from "../actions";
import { useTranslation } from "@/context/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";

function MagicLoginHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function executeMagicLogin() {
      if (!token) {
        if (isMounted) {
          setError(t("No access token provided."));
          setLoading(false);
        }
        return;
      }

      try {
        const result = await magicLoginAction(token);
        if (!isMounted) return;

        if (result.success && result.redirectPath) {
          router.push(result.redirectPath);
          router.refresh();
        } else {
          setError(result.error || t("Invalid or expired access link."));
          setLoading(false);
        }
      } catch {
        if (!isMounted) return;
        setError(t("An unexpected error occurred."));
        setLoading(false);
      }
    }

    // Use queueMicrotask so all setState calls happen asynchronously
    queueMicrotask(() => { void executeMagicLogin(); });

    return () => {
      isMounted = false;
    };
  }, [token, router, t]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-8 space-y-4 animate-fadeIn">
        <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin shadow-inner" />
        <p className="text-sm font-medium text-zinc-650 dark:text-zinc-300">
          {t("Validating secure access...")}
        </p>
        <p className="text-xs text-zinc-455 dark:text-zinc-555">
          {t("Please wait while we set up your session")}
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6 text-center animate-fadeIn">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-rose-500/10 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 text-rose-500 mb-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="w-6 h-6"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
            />
          </svg>
        </div>
        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
          {t("Access Failed")}
        </h2>
        <p className="text-sm text-zinc-555 dark:text-zinc-400 max-w-xs mx-auto">
          {t(error)}
        </p>
        <div className="pt-2 flex flex-col gap-2">
          <Link
            href="/auth/login"
            className="btn-primary w-full h-11 flex items-center justify-center"
          >
            {t("Go to Login")}
          </Link>
          <Link
            href="/"
            className="btn-secondary w-full h-11 flex items-center justify-center gap-2"
          >
            {t("Back to Portal")}
          </Link>
        </div>
      </div>
    );
  }

  return null;
}

export default function MagicLoginPage() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen relative bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 font-sans transition-colors">
      <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
        {/* Absolute Language Switcher at top-right */}
        <div className="absolute top-6 right-6 z-50">
          <LanguageSwitcher />
        </div>

        {/* Premium aesthetics gradients */}
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-indigo-500/10 dark:bg-violet-600/10 rounded-full blur-[120px] pointer-events-none z-[-10]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-cyan-500/10 dark:bg-emerald-600/10 rounded-full blur-[120px] pointer-events-none z-[-10]" />

        <div className="panel w-full max-w-md p-8 relative z-10 hover:border-zinc-300 dark:hover:border-zinc-700 hover:shadow-lg hover:shadow-indigo-500/[0.02] transition-all duration-300">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-650 to-cyan-500 text-white text-3xl font-extrabold mb-4 shadow-lg shadow-indigo-600/20">
              AI
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white mb-2">
              {t("Magic Access")}
            </h1>
            <p className="text-sm text-zinc-555 dark:text-zinc-400">
              {t("Secure passwordless authentication")}
            </p>
          </div>

          <Suspense
            fallback={
              <div className="flex flex-col items-center justify-center py-8 space-y-4">
                <div className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
                <p className="text-xs text-zinc-555 dark:text-zinc-555">
                  {t("Initializing secure handshake...")}
                </p>
              </div>
            }
          >
            <MagicLoginHandler />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

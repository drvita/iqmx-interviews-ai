"use client";

import React, { useActionState, useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { loginAction, LoginState } from "../actions";
import { useTranslation } from "@/context/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";

interface ValidationError {
  loc?: (string | number)[];
  msg?: string;
  type?: string;
  ctx?: {
    min_length?: number;
  };
}

// Formats validation errors (like Pydantic JSON list) or specific errors to be user-friendly
function formatErrorMessage(
  error: string | null,
  t: (key: string) => string,
): string | null {
  if (!error) return null;

  // Try to parse if it is a JSON validation error from Pydantic
  if (error.trim().startsWith("[") && error.trim().endsWith("]")) {
    try {
      const parsed = JSON.parse(error);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
          .map((err: ValidationError) => {
            const field = err.loc && err.loc.length > 1 ? err.loc[1] : null;
            const msg = err.msg || "Invalid value";

            if (field === "password" && err.type === "string_too_short") {
              return t("Password must be at least {min} characters.").replace(
                "{min}",
                (err.ctx?.min_length || 6).toString(),
              );
            }
            if (field === "email") {
              return t("Please enter a valid email address.");
            }

            const fieldStr = field !== null && field !== undefined ? String(field) : "";
            const fieldPrefix = fieldStr
              ? `${fieldStr.charAt(0).toUpperCase() + fieldStr.slice(1)}: `
              : "";
            return `${fieldPrefix}${t(msg)}`;
          })
          .join(" ");
      }
    } catch {
      // Graceful fallback
    }
  }

  if (
    error.toLowerCase().includes("incorrect email or password") ||
    error.toLowerCase().includes("not authenticated")
  ) {
    return t("Incorrect email or password.");
  }

  return t(error);
}

// LoginForm component wrapped in Suspense because it uses useSearchParams()
function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/";
  const wasRegistered = searchParams.get("registered") === "true";
  const { t } = useTranslation();

  const initialState: LoginState = {
    success: false,
    error: null,
    redirectPath: undefined,
    email: "",
  };

  const [state, formAction, isPending] = useActionState(
    loginAction,
    initialState,
  );
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (state.success && state.redirectPath) {
      router.push(state.redirectPath);
      router.refresh();
    }
  }, [state.success, state.redirectPath, router]);

  return (
    <form action={formAction} className="space-y-6">
      {/* Hidden input to pass redirect parameter to server action */}
      <input type="hidden" name="redirect" value={redirect} />

      {wasRegistered && !state.error && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-2 animate-fadeIn">
          <span className="text-sm">✓</span>
          <p>
            {t("Registration successful! Please sign in with your password.")}
          </p>
        </div>
      )}

      <div className="space-y-2">
        <label
          htmlFor="email"
          className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block"
        >
          {t("Email Address")}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          disabled={isPending}
          defaultValue={state.email || ""}
          placeholder="email@example.com"
          className="form-input disabled:opacity-50 disabled:cursor-not-allowed"
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="password"
          className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block"
        >
          {t("Password")}
        </label>
        <div className="relative flex items-center">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            disabled={isPending}
            placeholder="••••••••"
            className="form-input pr-10 disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
          >
            {showPassword ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
                />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      {state.error && (
        <div className="p-3 bg-rose-500/10 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-xl text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2 animate-fadeIn">
          <span className="text-sm">⚠️</span>
          <p>{formatErrorMessage(state.error, t)}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="btn-primary w-full h-11 relative flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
      >
        {isPending ? (
          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        ) : (
          t("Sign In")
        )}
      </button>

      <div className="text-center mt-6 space-y-4">
        <div className="flex flex-col gap-2">
          <Link
            href="/"
            className="btn-secondary w-full h-11 flex items-center justify-center gap-2"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="w-4 h-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
              />
            </svg>
            {t("Back to Portal")}
          </Link>

          <Link
            href={`/auth/create${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}
            className="text-xs font-semibold text-zinc-550 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors mt-2"
          >
            {t("Don't have an account? Register as Candidate")}
          </Link>
        </div>
        <p className="text-[11px] text-zinc-455 dark:text-zinc-555">
          {t("Having issues signing in? Contact the system administrator.")}
        </p>
      </div>
    </form>
  );
}

export default function LoginPage() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen relative bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 font-sans transition-colors">
      <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
        {/* Absolute Language Switcher at top-right with high z-index, inside the flex wrapper */}
        <div className="absolute top-6 right-6 z-50">
          <LanguageSwitcher />
        </div>

        {/* Decorative premium gradients with negative z-index to stay below everything */}
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-indigo-500/10 dark:bg-violet-600/10 rounded-full blur-[120px] pointer-events-none z-[-10]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-cyan-500/10 dark:bg-emerald-600/10 rounded-full blur-[120px] pointer-events-none z-[-10]" />

        <div className="panel w-full max-w-md p-8 relative z-10 hover:border-zinc-300 dark:hover:border-zinc-700 hover:shadow-lg hover:shadow-indigo-500/[0.02] transition-all duration-300">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-650 to-cyan-500 text-white text-3xl font-extrabold mb-4 shadow-lg shadow-indigo-600/20">
              AI
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white mb-2">
              {t("Sign In")}
            </h1>
            <p className="text-sm text-zinc-555 dark:text-zinc-400">
              {t("Access the intelligent recruitment portal")}
            </p>
          </div>

          <Suspense
            fallback={
              <div className="flex flex-col items-center justify-center py-8 space-y-4">
                <div className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
                <p className="text-xs text-zinc-555 dark:text-zinc-555">
                  {t("Loading form...")}
                </p>
              </div>
            }
          >
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

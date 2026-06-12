"use client";

import React, { useActionState, useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { registerAction, RegisterState } from "../actions";
import { useTranslation } from "@/context/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";

// Formats validation errors (like Pydantic JSON list) or specific errors to be user-friendly
function formatErrorMessage(error: string | null, t: (key: string) => string): string | null {
  if (!error) return null;

  if (error.trim().startsWith("[") && error.trim().endsWith("]")) {
    try {
      const parsed = JSON.parse(error);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return parsed.map((err: any) => {
          const field = err.loc && err.loc.length > 1 ? err.loc[1] : null;
          const msg = err.msg || "Invalid value";

          if (field === "password" && err.type === "string_too_short") {
            return t("Password must be at least {min} characters.").replace("{min}", (err.ctx?.min_length || 6).toString());
          }
          if (field === "email") {
            return t("Please enter a valid email address.");
          }

          const fieldPrefix = field ? `${field.charAt(0).toUpperCase() + field.slice(1)}: ` : "";
          return `${fieldPrefix}${t(msg)}`;
        }).join(" ");
      }
    } catch {
      // Fallback
    }
  }

  if (error.toLowerCase().includes("email already registered")) {
    return t("This email address is already registered.");
  }

  return t(error);
}

function RegisterForm({ onRoleChange }: { onRoleChange: (role: "Candidate" | "Interviewer") => void }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/";
  const { t } = useTranslation();

  const queryRole = searchParams.get("role");
  const defaultRole = (queryRole === "Interviewer" || queryRole === "interviewer") ? "Interviewer" : "Candidate";

  const initialState: RegisterState = {
    success: false,
    error: null,
    email: "",
    fullName: "",
    role: defaultRole,
    companyName: "",
  };

  const [state, formAction, isPending] = useActionState(registerAction, initialState);
  const [role, setRole] = useState<"Candidate" | "Interviewer">(defaultRole);
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  // Sync role state with action state in case of server errors returning previous values
  useEffect(() => {
    if (state.role === "Interviewer" || state.role === "Candidate") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRole(state.role);
    }
  }, [state.role]);

  // Propagate role changes to parent component
  useEffect(() => {
    onRoleChange(role);
  }, [role, onRoleChange]);

  useEffect(() => {
    if (state.success) {
      if (state.role === "Interviewer") {
        router.push("/interviewer");
      } else {
        router.push("/candidate/wizard");
      }
      router.refresh();
    }
  }, [state.success, state.role, router]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    setLocalError(null);
    const data = new FormData(e.currentTarget);
    const pass = data.get("password") as string;
    const compName = data.get("companyName") as string | null;

    if (pass.length < 6) {
      e.preventDefault();
      setLocalError(t("Password must be at least 6 characters long."));
      return;
    }

    if (pass !== confirmPassword) {
      e.preventDefault();
      setLocalError(t("Passwords do not match."));
      return;
    }

    if (role === "Interviewer" && (!compName || !compName.trim())) {
      e.preventDefault();
      setLocalError(t("Company name is required for interviewer"));
      return;
    }
  };

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-4">
      {/* Role Selection */}
      <div className="space-y-1">
        <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
          {t("Register as")}
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isPending}
            onClick={() => setRole("Candidate")}
            className={`px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all duration-200 cursor-pointer ${
              role === "Candidate"
                ? "bg-indigo-600/10 border-indigo-500 text-indigo-600 dark:text-indigo-400"
                : "border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-900"
            }`}
          >
            👤 {t("Candidate")}
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => setRole("Interviewer")}
            className={`px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all duration-200 cursor-pointer ${
              role === "Interviewer"
                ? "bg-indigo-600/10 border-indigo-500 text-indigo-600 dark:text-indigo-400"
                : "border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-900"
            }`}
          >
            💼 {t("Interviewer")}
          </button>
        </div>
        <input type="hidden" name="role" value={role} />
      </div>

      <div className="space-y-1">
        <label
          htmlFor="fullName"
          className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block"
        >
          {t("Full Name")}
        </label>
        <input
          id="fullName"
          name="fullName"
          type="text"
          required
          disabled={isPending}
          defaultValue={state.fullName || ""}
          placeholder="John Doe"
          className="form-input disabled:opacity-50"
        />
      </div>

      {role === "Interviewer" && (
        <div className="space-y-1 animate-fadeIn">
          <label
            htmlFor="companyName"
            className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block"
          >
            {t("Company Name")}
          </label>
          <input
            id="companyName"
            name="companyName"
            type="text"
            required
            disabled={isPending}
            defaultValue={state.companyName || ""}
            placeholder="e.g. Acme Corp"
            className="form-input disabled:opacity-50"
          />
        </div>
      )}

      <div className="space-y-1">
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
          className="form-input disabled:opacity-50"
        />
      </div>

      <div className="space-y-1">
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
            className="form-input pr-10 disabled:opacity-50"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
          >
            {showPassword ? (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <div className="space-y-1">
        <label
          htmlFor="confirmPassword"
          className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block"
        >
          {t("Confirm Password")}
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type={showPassword ? "text" : "password"}
          required
          disabled={isPending}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="••••••••"
          className="form-input disabled:opacity-50"
        />
      </div>

      {(localError || state.error) && (
        <div className="p-3 bg-rose-500/10 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-xl text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2 animate-fadeIn">
          <span className="text-sm">⚠️</span>
          <p>{localError || formatErrorMessage(state.error, t)}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="btn-primary w-full h-11 relative flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 mt-2"
      >
        {isPending ? (
          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        ) : (
          t("Register Account")
        )}
      </button>

      <div className="text-center mt-6 space-y-4">
        <div className="flex flex-col gap-2">
          <Link
            href="/"
            className="btn-secondary w-full h-11 flex items-center justify-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
            {t("Back to Portal")}
          </Link>
          
          <Link
            href={`/auth/login${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}
            className="text-xs font-semibold text-zinc-550 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors mt-2"
          >
            {t("Already have an account? Sign In")}
          </Link>
        </div>
        <p className="text-[11px] text-zinc-455 dark:text-zinc-555">
          {t("Having issues registering? Contact the recruitment team.")}
        </p>
      </div>
    </form>
  );
}

export default function RegisterPage() {
  const { t } = useTranslation();
  const [role, setRole] = useState<"Candidate" | "Interviewer">("Candidate");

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

        {/* Responsive grid container holding both Form Panel and Benefits Panel */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 w-full max-w-md md:max-w-4xl relative z-10 items-stretch">
          
          {/* Column 1: Register Form Panel */}
          <div className="panel md:col-span-7 p-8 hover:border-zinc-300 dark:hover:border-zinc-700 hover:shadow-lg hover:shadow-indigo-500/[0.02] transition-all duration-300 flex flex-col justify-between">
            <div>
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-650 to-cyan-500 text-white text-3xl font-extrabold mb-4 shadow-lg shadow-indigo-600/20">
                  AI
                </div>
                <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white mb-2">
                  {t("Create Account")}
                </h1>
                <p className="text-sm text-zinc-555 dark:text-zinc-400">
                  {t("Register as a candidate to participate in job assessments or as an interviewer to manage them")}
                </p>
              </div>

              <Suspense
                fallback={
                  <div className="flex flex-col items-center justify-center py-8 space-y-4">
                    <div className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
                    <p className="text-xs text-zinc-555 dark:text-zinc-555">{t("Loading form...")}</p>
                  </div>
                }
              >
                <RegisterForm onRoleChange={setRole} />
              </Suspense>
            </div>
          </div>

          {/* Column 2: Marketing / Benefits Panel */}
          <div className={`panel md:col-span-5 p-8 flex flex-col justify-center relative overflow-hidden transition-all duration-500 border ${
            role === "Candidate"
              ? "bg-gradient-to-br from-indigo-500/5 via-violet-500/5 to-transparent border-indigo-500/20 dark:border-indigo-500/10 shadow-indigo-500/[0.02]"
              : "bg-gradient-to-br from-emerald-500/5 via-teal-500/5 to-transparent border-emerald-500/20 dark:border-emerald-500/10 shadow-emerald-500/[0.02]"
          }`}>
            {/* Dynamic blurred glow background inside card */}
            <div className={`absolute -right-10 -top-10 w-40 h-40 rounded-full blur-[60px] opacity-20 pointer-events-none transition-colors duration-500 ${
              role === "Candidate" ? "bg-indigo-500" : "bg-emerald-500"
            }`} />
            
            <div className="relative z-10 space-y-6">
              <div>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-colors duration-500 ${
                  role === "Candidate"
                    ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                    : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                }`}>
                  {role === "Candidate" ? "👤 " + t("Candidate") : "💼 " + t("Interviewer")}
                </span>
                <h2 className="text-xl font-extrabold tracking-tight mt-3 text-zinc-900 dark:text-white transition-all duration-300">
                  {role === "Candidate" ? t("Candidate Benefits") : t("Interviewer Benefits")}
                </h2>
              </div>

              {/* Dynamic Benefits List with icons and Fade-In transition */}
              <ul key={role} className="space-y-4 animate-fadeIn">
                {role === "Candidate" ? (
                  <>
                    <li className="flex gap-3 items-start">
                      <span className="flex items-center justify-center w-6 h-6 rounded-lg bg-indigo-500/10 text-xs shrink-0">🎙️</span>
                      <div>
                        <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{t("Interactive voice assessments")}</h4>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{t("Take real-world interviews through interactive audio/video assessments.")}</p>
                      </div>
                    </li>
                    <li className="flex gap-3 items-start">
                      <span className="flex items-center justify-center w-6 h-6 rounded-lg bg-indigo-500/10 text-xs shrink-0">⚡</span>
                      <div>
                        <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{t("Fast results & feedback")}</h4>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{t("Receive automated screening results without long waiting times.")}</p>
                      </div>
                    </li>
                    <li className="flex gap-3 items-start">
                      <span className="flex items-center justify-center w-6 h-6 rounded-lg bg-indigo-500/10 text-xs shrink-0">📈</span>
                      <div>
                        <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{t("Showcase soft & technical skills")}</h4>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{t("Highlight your qualifications and communication abilities directly to hiring teams.")}</p>
                      </div>
                    </li>
                    <li className="flex gap-3 items-start">
                      <span className="flex items-center justify-center w-6 h-6 rounded-lg bg-indigo-500/10 text-xs shrink-0">🔒</span>
                      <div>
                        <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{t("Secure & confidential database")}</h4>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{t("Your data is protected with the highest security standards.")}</p>
                      </div>
                    </li>
                  </>
                ) : (
                  <>
                    <li className="flex gap-3 items-start">
                      <span className="flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-500/10 text-xs shrink-0">📊</span>
                      <div>
                        <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{t("Objective evaluations by AI")}</h4>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{t("Consistent, unbiased assessments analyzed by advanced language models.")}</p>
                      </div>
                    </li>
                    <li className="flex gap-3 items-start">
                      <span className="flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-500/10 text-xs shrink-0">⏳</span>
                      <div>
                        <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{t("Time-saving screening automation")}</h4>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{t("Automatically filter and rank qualified candidates before live interviews.")}</p>
                      </div>
                    </li>
                    <li className="flex gap-3 items-start">
                      <span className="flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-500/10 text-xs shrink-0">💼</span>
                      <div>
                        <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{t("Centralized management & detailed statistics")}</h4>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{t("Create job profiles, schedule calls, and view comprehensive feedback reports.")}</p>
                      </div>
                    </li>
                    <li className="flex gap-3 items-start">
                      <span className="flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-500/10 text-xs shrink-0">🎯</span>
                      <div>
                        <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{t("Coverage bonus for urgent roles")}</h4>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{t("Inject score weight rules to prioritize hiring for vacant or urgent positions.")}</p>
                      </div>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

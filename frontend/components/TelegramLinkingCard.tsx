"use client";

import React, { useState, useEffect } from "react";
import { useTranslation } from "@/context/LanguageContext";
import {
  requestTelegramCodeAction,
  unlinkProviderAction,
} from "@/lib/profile-actions";

import { getTelegramBotUsername } from "@/lib/config";

interface TelegramLinkingCardProps {
  initialLinked: boolean;
  telegramUsername?: string;
}

export default function TelegramLinkingCard({
  initialLinked,
  telegramUsername,
}: TelegramLinkingCardProps) {
  const resolvedUsername = (telegramUsername || getTelegramBotUsername() || "TalentFlowBot").replace(/^@/, "");
  const { t } = useTranslation();
  const [isLinked, setIsLinked] = useState(initialLinked);
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0); // in seconds
  const [error, setError] = useState<string | null>(null);

  // Restore active code from localStorage on mount
  useEffect(() => {
    const checkSavedCode = () => {
      const savedCode = localStorage.getItem("telegram_link_code");
      const savedExpiresAt = localStorage.getItem("telegram_link_expires_at");

      if (savedCode && savedExpiresAt) {
        const expiresAt = new Date(savedExpiresAt);
        const now = new Date();
        const diffSeconds = Math.floor(
          (expiresAt.getTime() - now.getTime()) / 1000,
        );

        if (diffSeconds > 0) {
          setCode(savedCode);
          setTimeLeft(diffSeconds);
        } else {
          // Clear expired storage
          localStorage.removeItem("telegram_link_code");
          localStorage.removeItem("telegram_link_expires_at");
        }
      }
    };

    // Defer execution to avoid sync setState warning and hydration mismatch
    const timerId = setTimeout(checkSavedCode, 0);
    return () => clearTimeout(timerId);
  }, []);

  // Timer countdown hook
  useEffect(() => {
    if (timeLeft <= 0) {
      if (code) {
        // Code expired, clean up (deferred to avoid sync setState during render)
        setTimeout(() => {
          setCode(null);
          localStorage.removeItem("telegram_link_code");
          localStorage.removeItem("telegram_link_expires_at");
        }, 0);
      }
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, code]);

  const handleGenerateCode = async () => {
    setLoading(true);
    setError(null);
    const result = await requestTelegramCodeAction();
    setLoading(false);

    if (result.success && result.code && result.expires_at) {
      setCode(result.code);
      const expiresAt = new Date(result.expires_at);
      const now = new Date();
      const diffSeconds = Math.floor(
        (expiresAt.getTime() - now.getTime()) / 1000,
      );
      setTimeLeft(diffSeconds > 0 ? diffSeconds : 900);

      // Save to localStorage so it persists across page reloads
      localStorage.setItem("telegram_link_code", result.code);
      localStorage.setItem("telegram_link_expires_at", result.expires_at);
    } else {
      setError(result.error || t("Failed to generate connection code."));
    }
  };

  const handleCancelCode = () => {
    setCode(null);
    setTimeLeft(0);
    localStorage.removeItem("telegram_link_code");
    localStorage.removeItem("telegram_link_expires_at");
  };

  const handleUnlink = async () => {
    if (!confirm(t("Are you sure you want to unlink your Telegram channel?"))) {
      return;
    }

    setLoading(true);
    setError(null);
    const result = await unlinkProviderAction("telegram");
    setLoading(false);

    if (result.success) {
      setIsLinked(false);
      setCode(null);
      setTimeLeft(0);
      localStorage.removeItem("telegram_link_code");
      localStorage.removeItem("telegram_link_expires_at");
    } else {
      setError(result.error || t("Failed to unlink Telegram account."));
    }
  };

  // Format time (e.g. 14:59)
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="bg-white border border-[#E7E5E4] rounded-2xl shadow-sm overflow-hidden relative">
      <div className="h-[3px] w-full bg-[#0F766E]" />

      <div className="p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center text-2xl shadow-inner border border-sky-500/20">
            ✈️
          </div>
          <div>
            <h3 className="text-md font-bold text-white tracking-tight">
              {t("Telegram Integration")}
            </h3>
            <p className="text-[11px] text-zinc-400">
              {t("Link your user account with Telegram for secure alerts.")}
            </p>
          </div>
        </div>

        {/* Error Messages */}
        {error && (
          <div className="p-3 text-xs bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl flex gap-2">
            <span>⚠️</span>
            <p className="font-medium">{error}</p>
          </div>
        )}

        {/* State Conditional Render */}
        {isLinked ? (
          /* STATE 3: Linked */
          <div className="space-y-4">
            <div className="p-4 bg-emerald-500/5 border border-emerald-500/15 rounded-xl flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-emerald-500/10 flex items-center justify-center text-xs text-emerald-400">
                ✓
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-emerald-400 uppercase tracking-wide">
                  {t("Active Connection")}
                </p>
                <p className="text-[11px] text-zinc-400 mt-0.5 truncate">
                  {t(
                    "Your account is linked with Telegram bot @{username}",
                  ).replace("{username}", resolvedUsername)}
                </p>
              </div>
            </div>

            <p className="text-[11px] text-zinc-400 leading-relaxed">
              {t(
                "You will receive alerts directly. To transfer the connection to another channel or to stop receiving alerts, unlink your account below.",
              )}
            </p>

            <button
              onClick={handleUnlink}
              disabled={loading}
              className="w-full h-10 border border-zinc-800 hover:border-rose-500/30 hover:bg-rose-500/10 text-zinc-400 hover:text-rose-400 text-xs font-semibold rounded-xl transition-all duration-300 flex items-center justify-center disabled:opacity-50 disabled:pointer-events-none"
            >
              {loading ? t("Processing...") : t("Unlink Telegram")}
            </button>
          </div>
        ) : code ? (
          /* STATE 2: Code generated & countdown */
          <div className="space-y-5">
            <div className="p-5 bg-zinc-950/80 border border-zinc-800/80 rounded-xl text-center space-y-4 relative overflow-hidden">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider">
                  {t("Verification Code")}
                </span>
                <div className="text-3xl font-extrabold text-white tracking-widest font-mono py-1 animate-pulse">
                  {code}
                </div>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                <span>
                  {t("Expires in {time}").replace(
                    "{time}",
                    formatTime(timeLeft),
                  )}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold text-white">
                {t("How to link your account:")}
              </h4>
              <ol className="text-[11px] text-zinc-400 space-y-2.5 list-decimal pl-4 leading-relaxed">
                <li>
                  {t("Open Telegram and search for bot ")}{" "}
                  <a
                    href={`https://t.me/${resolvedUsername}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0F766E] hover:underline font-bold"
                  >
                    @{resolvedUsername}
                  </a>
                </li>
                <li>
                  {t("Start a private conversation and write: ")}{" "}
                  <code className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-white font-mono text-[10px]">
                    /vincular
                  </code>{" "}
                  {t("or ask Diana: 'Diana, vincula mi cuenta'.")}
                </li>
                <li>
                  {t(
                    "Provide your account email and the 5-character verification code displayed above when prompted.",
                  )}
                </li>
              </ol>
            </div>

            <button
              onClick={handleCancelCode}
              className="w-full h-10 border border-zinc-800 hover:bg-zinc-800/60 text-zinc-350 text-xs font-semibold rounded-xl transition-all duration-300"
            >
              {t("Cancel Code")}
            </button>
          </div>
        ) : (
          /* STATE 1: Not linked, default */
          <div className="space-y-4">
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              {t(
                "Link your profile to receive updates, evaluations and notifications directly on your mobile device through our automated AI Telegram bot.",
              )}
            </p>

            <button
              onClick={handleGenerateCode}
              disabled={loading}
              className="w-full h-10 bg-sky-500 hover:bg-sky-400 text-zinc-950 hover:scale-[1.01] text-xs font-bold rounded-xl transition-all duration-300 shadow-lg shadow-sky-500/10 flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
            >
              {loading ? (
                t("Generating...")
              ) : (
                <>
                  <span>⚡</span>
                  {t("Generate Connection Code")}
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

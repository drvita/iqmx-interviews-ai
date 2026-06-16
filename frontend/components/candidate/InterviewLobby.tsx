"use client";

import { useState, useEffect } from "react";
import InterviewSession from "./InterviewSession";
import { startInterviewAction } from "@/app/admin/interviews/actions";
import { useTranslation } from "@/context/LanguageContext";

interface InterviewData {
  uuid: string;
  status: string;
  candidate: { full_name: string; email: string } | null;
  job_profile: { title: string; description: string | null } | null;
}

interface Props {
  interview: InterviewData;
}

export default function InterviewLobby({ interview }: Props) {
  const { t } = useTranslation();
  const [started, setStarted] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<"checking" | "prompt" | "granted" | "denied">("checking");
  const [stream, setStream] = useState<MediaStream | null>(null);

  const handleStart = async () => {
    setIsStarting(true);
    try {
      await startInterviewAction(interview.uuid);
      setStarted(true);
    } catch (err) {
      console.error("Failed to start interview:", err);
      alert(t("Failed to start interview. Please try again."));
    } finally {
      setIsStarting(false);
    }
  };

  const requestPermission = async () => {
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: true,
      });
      setStream(media);
      setPermissionStatus("granted");
    } catch (err) {
      console.error("Camera/Mic permission request failed:", err);
      setPermissionStatus("denied");
    }
  };

  useEffect(() => {
    // Defer requestPermission to avoid synchronous setState inside an effect
    const timer = setTimeout(() => {
      void requestPermission();
    }, 0);

    return () => {
      clearTimeout(timer);
      // Clean up the stream if the component unmounts without starting the session
      if (!started && stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (started && stream) {
    return <InterviewSession interview={interview} initialStream={stream} />;
  }

  const candidateName = interview.candidate?.full_name ?? "Candidate";
  const jobTitle = interview.job_profile?.title ?? "Evaluation";
  const firstName = candidateName.split(" ")[0];

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center p-6 relative">
      <div className="relative max-w-2xl w-full space-y-8 z-10">
        {/* Logo / brand area */}
        <div className="text-center space-y-3">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md">
            <span className="text-2xl">🤖</span>
          </div>
          <p className="text-slate-400 dark:text-slate-500 text-xs font-semibold tracking-wider uppercase">
            AI Interviewer
          </p>
        </div>

        {permissionStatus === "checking" && (
          <div className="candidate-panel p-8 text-center space-y-6">
            <div className="flex justify-center py-4">
              <svg className="animate-spin h-10 w-10 text-emerald-500" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t("Checking camera and microphone permissions...")}
            </p>
          </div>
        )}

        {permissionStatus === "denied" && (
          <div className="candidate-panel p-8 text-center space-y-6">
            <div className="mx-auto w-16 h-16 bg-rose-500/10 border border-rose-500/20 rounded-full flex items-center justify-center text-rose-500 text-2xl animate-pulse">
              📹
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t("Camera & Mic Access Required")}</h1>
              <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed max-w-md mx-auto">
                {t("To conduct this automated video evaluation, we need access to your system camera and microphone. Please grant permission to proceed.")}
              </p>
            </div>
            <button
              onClick={requestPermission}
              className="candidate-btn-primary w-full max-w-sm mx-auto block"
            >
              {t("Grant Permission")}
            </button>
          </div>
        )}

        {permissionStatus === "granted" && (
          <div className="candidate-panel p-8 space-y-7 animate-fade-in">
            {/* Welcome heading */}
            <div className="text-center space-y-2">
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                {t("Welcome, {name}! 👋").replace("{name}", firstName)}
              </h1>
              <p className="text-slate-550 dark:text-slate-400 text-sm">
                {t("You are about to start your interview for the position of")}
              </p>
              <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{jobTitle}</p>
            </div>

            {/* Divider */}
            <div className="h-px bg-slate-200 dark:bg-slate-800" />

            {/* Details grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-100/50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1">
                <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-semibold">
                  {t("Candidate")}
                </p>
                <p className="text-slate-800 dark:text-slate-200 text-sm font-semibold">{candidateName}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                  {interview.candidate?.email}
                </p>
              </div>
              <div className="bg-slate-100/50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1">
                <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-semibold">
                  {t("Vacancy Profile")}
                </p>
                <p className="text-slate-800 dark:text-slate-200 text-sm font-semibold">{jobTitle}</p>
                {interview.job_profile?.description && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                    {interview.job_profile.description}
                  </p>
                )}
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-emerald-500/5 dark:bg-emerald-950/10 border border-emerald-500/10 dark:border-emerald-900/30 rounded-2xl p-5 space-y-3">
              <p className="text-sm font-bold text-emerald-650 dark:text-emerald-400">
                {t("📋 Before you begin")}
              </p>
              <ul className="space-y-1.5 text-sm text-slate-550 dark:text-slate-400">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 mt-0.5">•</span>
                  {t("Make sure your microphone and camera remain enabled.")}
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 mt-0.5">•</span>
                  {t("The AI interviewer will ask questions and you will answer orally.")}
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 mt-0.5">•</span>
                  {t("Click Speak when you are ready to answer, and Stop when finished.")}
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 mt-0.5">•</span>
                  {t("The interviewer's questions will also be shown as a visual text aid.")}
                </li>
              </ul>
            </div>

            {/* CTA button */}
            <div className="flex justify-center pt-2">
              <button
                id="start-interview-btn"
                onClick={handleStart}
                disabled={isStarting}
                className="candidate-btn-primary px-10 py-4 h-13 text-sm font-extrabold disabled:opacity-50"
              >
                <span>{isStarting ? t("Starting...") : t("Start Interview")}</span>
                <span>→</span>
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <p className="text-center text-xs text-slate-400 dark:text-slate-500">
          {t("Session ID:")}{" "}
          <span className="font-mono">{interview.uuid}</span>
        </p>
      </div>
    </div>
  );
}

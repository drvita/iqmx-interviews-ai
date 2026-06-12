"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createInterviewAction } from "@/app/admin/interviews/actions";
import { UserMeResponse, getUserCvsAction, CandidateCVResponse } from "@/app/auth/actions";
import CandidateRequirements from "@/app/candidate/components/CandidateRequirements";
import { useTranslation } from "@/context/LanguageContext";
import LoggedOutApplyCard from "./LoggedOutApplyCard";

interface ApplyFormProps {
  jobProfileId: number;
  jobProfileUuid: string;
  initialUser: UserMeResponse | null;
}

export default function ApplyForm({ jobProfileId, jobProfileUuid, initialUser }: ApplyFormProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [blockedByRequirements, setBlockedByRequirements] = useState(false);
  const [cvs, setCvs] = useState<CandidateCVResponse[]>([]);
  const [selectedCvId, setSelectedCvId] = useState<number | "">("");

  useEffect(() => {
    if (initialUser && initialUser.role?.name === "Candidate") {
      getUserCvsAction().then((data) => {
        setCvs(data);
        if (data.length > 0) {
          setSelectedCvId(data[0].id);
        }
      });
    }
  }, [initialUser]);

  // 1. If not logged in, render the separate card with redirect links
  if (!initialUser) {
    return <LoggedOutApplyCard jobProfileUuid={jobProfileUuid} />;
  }

  // 2. Logged-in check: only candidates can apply
  const isCandidate = initialUser.role?.name === "Candidate";
  if (!isCandidate) {
    return null;
  }

  const handleApplyDirectly = async () => {
    if (blockedByRequirements) {
      setErrorMsg(t("You must complete all profile requirements before applying."));
      return;
    }

    if (cvs.length > 0 && !selectedCvId) {
      setErrorMsg(t("Please select a CV to link to your application."));
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      const res = await createInterviewAction({
        job_profile_id: jobProfileId,
        candidate_full_name: initialUser.full_name,
        candidate_email: initialUser.email,
        scheduled_at: null,
        candidate_cv_id: selectedCvId ? Number(selectedCvId) : null,
      });

      if (res && (res.uuid || res.id)) {
        // Use window.location.href to prevent Next.js concurrent transition bugs and force fresh load
        window.location.href = "/candidate";
      } else {
        setErrorMsg(t("Could not initiate interview. Please try again."));
        setLoading(false);
      }
    } catch (err: any) {
      console.error("Apply directly error:", err);
      const errMsg = err instanceof Error ? err.message : String(err);
      if (errMsg.toLowerCase().includes("already registered") || errMsg.toLowerCase().includes("duplicate")) {
        setErrorMsg(t("You have already applied/registered for this position."));
      } else {
        setErrorMsg(t("An unexpected error occurred. Please contact recruitment support."));
      }
      setLoading(false);
    }
  };

  return (
    <div className="panel space-y-6 relative overflow-hidden">
      {/* Decorative gradient light */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 blur-2xl -z-10 rounded-full" />

      {/* Title */}
      <div className="space-y-1.5">
        <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100">
          {t("Apply for this Position")}
        </h3>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {blockedByRequirements 
            ? t("You must complete the following requirements before applying.")
            : t("Submit your application. Our AI will review your CV to verify it matches this role.")}
        </p>
      </div>

      <div className="p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/50 dark:border-indigo-900/40 text-xs space-y-2">
        <p className="text-zinc-500 dark:text-zinc-400 font-medium">
          {t("Applying as:")}
        </p>
        <div className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
          {initialUser.full_name}
        </div>
        <div className="text-zinc-500 dark:text-zinc-500 font-mono text-[10px]">
          {initialUser.email}
        </div>
      </div>

      {/* Requirements Warnings */}
      <CandidateRequirements 
        keysToValidate={["profile_incomplete", "cv_missing"]} 
        onBlocked={setBlockedByRequirements} 
      />

      {/* CV Selector */}
      {!blockedByRequirements && cvs.length > 0 && (
        <div className="space-y-2">
          <label
            htmlFor="cvSelector"
            className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block"
          >
            {t("Select CV / Selecciona tu CV (Required)")}
          </label>
          <select
            id="cvSelector"
            required
            value={selectedCvId}
            onChange={(e) => setSelectedCvId(e.target.value ? Number(e.target.value) : "")}
            disabled={loading}
            className="form-input h-11 text-xs cursor-pointer bg-white dark:bg-zinc-900 border border-zinc-250 dark:border-zinc-800 rounded-xl"
          >
            <option value="" disabled>{t("-- Select a CV / Selecciona un CV --")}</option>
            {cvs.map((cv) => (
              <option key={cv.id} value={cv.id}>
                {cv.title || cv.file_path.split("/").pop()}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* How it works info */}
      {!blockedByRequirements && (
        <div className="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200/50 dark:border-amber-900/30 text-[11px] text-amber-700 dark:text-amber-400 leading-relaxed space-y-1">
          <p className="font-semibold">{t("📋 How it works:")}</p>
          <p>{t("Our AI will review your CV against this position's requirements. If your profile matches, you'll be able to schedule your interview from your dashboard.")}</p>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-lg bg-rose-500/10 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 text-[11px] text-rose-600 dark:text-rose-400 leading-normal">
          ⚠️ {errorMsg}
        </div>
      )}

      {!blockedByRequirements && (
        <button
          onClick={handleApplyDirectly}
          disabled={loading}
          className="btn-primary w-full h-11 text-xs font-bold"
        >
          {loading ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white dark:text-zinc-955" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              {t("Reviewing your profile...")}
            </>
          ) : (
            t("Apply Now")
          )}
        </button>
      )}
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { getUserRequirementsAction, UserRequirement } from "@/app/auth/actions";
import { useTranslation } from "@/context/LanguageContext";

interface CandidateRequirementsProps {
  keysToValidate?: string[];
  onBlocked?: (blocked: boolean) => void;
  className?: string;
}

export default function CandidateRequirements({
  keysToValidate,
  onBlocked,
  className = "",
}: CandidateRequirementsProps) {
  const [requirements, setRequirements] = useState<UserRequirement[]>([]);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    let active = true;
    async function fetchRequirements() {
      try {
        const data = await getUserRequirementsAction();
        if (active) {
          // Filter requirements if keysToValidate is provided
          const filtered = keysToValidate
            ? data.filter((req) => keysToValidate.includes(req.key))
            : data;
          setRequirements(filtered);
          
          if (onBlocked) {
            onBlocked(filtered.length > 0);
          }
        }
      } catch (err) {
        console.error("Failed to load requirements:", err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchRequirements();
    return () => {
      active = false;
    };
  }, [keysToValidate, onBlocked]);

  if (loading || requirements.length === 0) {
    return null;
  }

  // Check if any requirements are blocking
  const blockingReq = requirements.find((req) => req.is_blocking);

  return (
    <div className={`space-y-3 ${className}`}>
      {requirements.map((req) => (
        <div
          key={req.key}
          className={`flex items-start gap-3 p-4 rounded-xl border transition-all text-sm ${
            req.severity === "error" || req.is_blocking
              ? "bg-rose-500/10 border-rose-500/20 text-rose-700 dark:text-rose-400"
              : req.severity === "warning"
              ? "bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-400"
              : "bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-350"
          }`}
        >
          <span className="text-base select-none mt-0.5">
            {req.severity === "error" || req.is_blocking ? "❌" : req.severity === "warning" ? "⚠️" : "ℹ️"}
          </span>
          <div className="flex-1 space-y-1">
            <p className="font-semibold leading-normal">{t(req.message)}</p>
            {req.resolution_path && (
              <Link
                href={req.resolution_path}
                className="inline-flex items-center text-xs font-bold underline hover:no-underline transition-all mt-1 text-violet-600 dark:text-violet-400"
              >
                {t("Resolve here")} →
              </Link>
            )}
          </div>
        </div>
      ))}

      {/* Blocking Modal Overlay */}
      {blockingReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-xl mx-auto">
              🛑
            </div>
            <div className="space-y-1.5">
              <h4 className="text-lg font-bold text-zinc-900 dark:text-white">
                {t("Action Required")}
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                {t(blockingReq.message)} {t("You must resolve this blocking requirement to continue.")}
              </p>
            </div>
            {blockingReq.resolution_path && (
              <Link
                href={blockingReq.resolution_path}
                className="btn-primary w-full justify-center h-10 text-xs font-semibold"
              >
                {t("Resolve Requirement")}
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

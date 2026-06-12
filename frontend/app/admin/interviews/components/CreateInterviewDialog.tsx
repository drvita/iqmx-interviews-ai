"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { createInterviewAction, JobProfileResponse } from "../actions";
import { UserResponse } from "../../users/actions";
import AdminDialog from "../../components/AdminDialog";
import { useTranslation } from "@/context/LanguageContext";

interface CreateInterviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  jobProfiles: JobProfileResponse[];
  candidates: UserResponse[];
  fixedCandidateId?: string;
}

export default function CreateInterviewDialog({
  isOpen,
  onClose,
  onSuccess,
  jobProfiles,
  candidates,
  fixedCandidateId,
}: CreateInterviewDialogProps) {
  const { t } = useTranslation();
  // Form State
  const [candidateId, setCandidateId] = useState("");
  const [candidateSearch, setCandidateSearch] = useState("");
  const [jobProfileId, setJobProfileId] = useState(jobProfiles[0]?.id.toString() || "");
  const [scheduledAt, setScheduledAt] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Custom dropdown states
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Sync state on open
  useEffect(() => {
    if (isOpen) {
      if (fixedCandidateId) {
        setCandidateId(fixedCandidateId);
      } else {
        setCandidateId(candidates[0]?.id.toString() || "");
      }
      setCandidateSearch("");
      setIsDropdownOpen(false);
      setJobProfileId(jobProfiles[0]?.id.toString() || "");
      setScheduledAt("");
      setError(null);
    }
  }, [isOpen, jobProfiles, candidates, fixedCandidateId]);

  // Handle click outside dropdown to close it
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Filter candidates list based on search term
  const filteredCandidates = useMemo(() => {
    if (fixedCandidateId) return [];
    return candidates.filter(
      (c) =>
        c.full_name.toLowerCase().includes(candidateSearch.toLowerCase()) ||
        c.email.toLowerCase().includes(candidateSearch.toLowerCase())
    );
  }, [candidates, candidateSearch, fixedCandidateId]);

  // Selected candidate object representation
  const selectedCandidateObj = useMemo(() => {
    return candidates.find((c) => c.id.toString() === candidateId) || null;
  }, [candidates, candidateId]);

  // Automatically select the first filtered candidate if current selection is filtered out
  useEffect(() => {
    if (!fixedCandidateId && candidateSearch && filteredCandidates.length > 0) {
      const isStillVisible = filteredCandidates.some((c) => c.id.toString() === candidateId);
      if (!isStillVisible) {
        setCandidateId(filteredCandidates[0].id.toString());
      }
    }
  }, [candidateSearch, filteredCandidates, candidateId, fixedCandidateId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidateId) {
      setError(t("Please select a candidate."));
      return;
    }
    if (!jobProfileId) {
      setError(t("Please select a Job Profile."));
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let formattedDate: string | null = null;
      if (scheduledAt) {
        formattedDate = new Date(scheduledAt).toISOString();
      }

      await createInterviewAction({
        job_profile_id: parseInt(jobProfileId, 10),
        candidate_id: parseInt(candidateId, 10),
        scheduled_at: formattedDate,
      });

      onSuccess();
      onClose();
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(t("An unexpected error occurred."));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminDialog
      isOpen={isOpen}
      onClose={onClose}
      title={t("Schedule New Interview")}
      icon="📅"
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold border border-rose-100 dark:bg-rose-955/20 dark:text-rose-400 dark:border-rose-900/50">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Candidate select list */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
            {t("Candidate *")}
          </label>
          
          {fixedCandidateId ? (
            <input
              type="text"
              value={selectedCandidateObj ? `${selectedCandidateObj.full_name} (${selectedCandidateObj.email})` : ""}
              disabled
              className="admin-form-input disabled:opacity-60 disabled:cursor-not-allowed"
            />
          ) : (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="admin-form-input flex items-center justify-between text-left cursor-pointer focus:ring-1 focus:ring-violet-500"
              >
                <span className={selectedCandidateObj ? "text-zinc-900 dark:text-white" : "text-zinc-450"}>
                  {selectedCandidateObj 
                    ? `${selectedCandidateObj.full_name} (${selectedCandidateObj.email})` 
                    : t("Select candidate...")}
                </span>
                <span className="text-zinc-400 dark:text-zinc-600 text-xs">▼</span>
              </button>

              {isDropdownOpen && (
                <div className="absolute z-50 mt-1.5 w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl p-2 space-y-2">
                  <input
                    type="text"
                    placeholder={t("🔍 Search candidate...")}
                    value={candidateSearch}
                    onChange={(e) => setCandidateSearch(e.target.value)}
                    className="admin-form-input text-xs !h-9"
                    autoFocus
                  />
                  <div className="max-h-[200px] overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                    {filteredCandidates.length === 0 ? (
                      <div className="text-xs text-zinc-500 p-3 text-center">
                        {t("No candidates found")}
                      </div>
                    ) : (
                      filteredCandidates.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setCandidateId(c.id.toString());
                            setIsDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors flex flex-col ${
                            candidateId === c.id.toString()
                              ? "bg-violet-600 text-white"
                              : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
                          }`}
                        >
                          <span className="font-semibold">{c.full_name}</span>
                          <span className={`text-[10px] ${candidateId === c.id.toString() ? "text-violet-200" : "text-zinc-400 dark:text-zinc-500"}`}>
                            {c.email}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Job Profile / Vacancy Select */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
            {t("Job Profile *")}
          </label>
          <select
            value={jobProfileId}
            onChange={(e) => setJobProfileId(e.target.value)}
            required
            className="admin-form-input cursor-pointer"
          >
            {jobProfiles.length === 0 ? (
              <option value="" disabled>{t("No active profiles available")}</option>
            ) : (
              jobProfiles.map((profile) => (
                <option key={profile.id} value={profile.id} className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">
                  {profile.title}
                </option>
              ))
            )}
          </select>
        </div>

        {/* Scheduled At Date/Time Picker */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
            {t("Schedule Date & Time (Optional)")}
          </label>
          <input
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="admin-form-input cursor-pointer"
          />
        </div>

        {/* Actions bar */}
        <div className="admin-dialog-footer">
          <button
            onClick={onClose}
            type="button"
            className="admin-btn-secondary"
          >
            {t("Cancel")}
          </button>
          <button
            type="submit"
            disabled={loading}
            className="admin-btn-primary"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>{t("Saving...")}</span>
              </>
            ) : (
              t("Schedule")
            )}
          </button>
        </div>
      </form>
    </AdminDialog>
  );
}

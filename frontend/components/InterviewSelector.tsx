"use client";

import React from "react";
import Link from "next/link";
import { useDebugDashboard } from "../context/DebugDashboardContext";

export default function InterviewSelector() {
  const {
    interviews,
    selectedInterview,
    setSelectedInterview,
    setInterviewUuid,
    status,
    isFetchingInterviews,
    fetchInterviews,
  } = useDebugDashboard();

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedUuid = e.target.value;
    const match = interviews.find((item) => item.uuid === selectedUuid) || null;
    setSelectedInterview(match);
    if (match) {
      setInterviewUuid(match.uuid);
    } else {
      setInterviewUuid("");
    }
  };

  return (
    <div className="md:col-span-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl space-y-4 shadow-md text-zinc-900 dark:text-zinc-50">
      <div className="flex justify-between items-center">
        <h2 className="text-sm font-semibold tracking-wider uppercase text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
          <span>🆔</span> Active Interview Selection
        </h2>
        <button
          onClick={fetchInterviews}
          disabled={status !== "idle" || isFetchingInterviews}
          className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white disabled:opacity-30 p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          title="Refresh interview list"
        >
          <span
            className={`inline-block ${isFetchingInterviews ? "animate-spin" : ""}`}
          >
            🔄
          </span>
        </button>
      </div>

      {interviews.length === 0 ? (
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 text-center">
          <p className="text-sm text-amber-600 dark:text-amber-400 font-medium">
            ⚠️ No active interviews found
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Please run the database seed script (`seed.py`) or schedule a new interview in the dashboard.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative">
            <select
              value={selectedInterview?.uuid || ""}
              onChange={handleSelectChange}
              disabled={status !== "idle"}
              className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 focus:border-zinc-400 dark:focus:border-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-xl px-4 py-3 font-medium text-sm outline-none transition duration-150 appearance-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {interviews?.map((item) => (
                <option key={item.uuid} value={item.uuid}>
                  {item.candidate?.full_name || "Anonymous Candidate"} —{" "}
                  {item.job_profile?.title || "No Profile"}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-zinc-500">
              <span className="text-xs">▼</span>
            </div>
          </div>

          {selectedInterview && (
            <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider font-semibold">
                  Candidate
                </p>
                <p className="text-zinc-800 dark:text-zinc-200 font-medium mt-0.5">
                  {selectedInterview.candidate?.full_name || "N/A"}
                </p>
                <p className="text-xs text-zinc-500 font-mono mt-0.5">
                  {selectedInterview.candidate?.email || ""}
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider font-semibold">
                  Vacancy / Profile
                </p>
                <p className="text-zinc-800 dark:text-zinc-200 font-medium mt-0.5">
                  {selectedInterview.job_profile?.title || "N/A"}
                </p>
                <p className="text-xs text-zinc-500 mt-0.5 line-clamp-1">
                  {selectedInterview.job_profile?.description || ""}
                </p>
              </div>
              <div className="md:col-span-2 pt-2 border-t border-zinc-200 dark:border-zinc-800 flex justify-between items-center">
                <span className="text-xs text-zinc-500 font-mono">
                  UUID: {selectedInterview.uuid}
                </span>
                <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase px-2 py-0.5 rounded-full scale-90 origin-right">
                  Active
                </span>
              </div>
              <div className="md:col-span-2 pt-2">
                <Link
                  href={`/candidate/interview/${selectedInterview.uuid}`}
                  target="_blank"
                  className="inline-flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-zinc-950 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-150 hover:scale-102 shadow-sm"
                >
                  <span>🔗</span>
                  Open Candidate Link
                  <span className="text-xs opacity-70">↗</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

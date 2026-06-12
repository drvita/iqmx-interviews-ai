"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  getInterviewsAction,
  updateInterviewStatusAction,
  InterviewListResponse,
  InterviewListItem,
  JobProfileResponse,
} from "../actions";
import { UserResponse } from "../../users/actions";
import InterviewTable from "./InterviewTable";
import CreateInterviewDialog from "./CreateInterviewDialog";
import ResetInterviewDialog from "./ResetInterviewDialog";
import RescheduleInterviewDialog from "./RescheduleInterviewDialog";
import { useTranslation } from "@/context/LanguageContext";

interface InterviewsContainerProps {
  initialData: InterviewListResponse;
  jobProfiles: JobProfileResponse[];
  candidates: UserResponse[];
}

export default function InterviewsContainer({
  initialData,
  jobProfiles,
  candidates,
}: InterviewsContainerProps) {
  const { t } = useTranslation();
  // Filter States
  const [status, setStatus] = useState("");
  const [email, setEmail] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;

  // Grid Data States
  const [items, setItems] = useState<InterviewListItem[]>(initialData.items);
  const [total, setTotal] = useState(initialData.total);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modals visibility states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);

  const [resetTarget, setResetTarget] = useState<InterviewListItem | null>(
    null,
  );
  const [rescheduleTarget, setRescheduleTarget] =
    useState<InterviewListItem | null>(null);

  // Ref to prevent refetching initial data on mount
  const isInitialMount = useRef(true);

  // Load new records on filter or pagination change
  const loadRecords = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      setError(null);
      try {
        const offset = (targetPage - 1) * limit;
        const res = await getInterviewsAction({
          status: status || undefined,
          candidate_email: email.trim() || undefined,
          limit,
          offset,
        });
        setItems(res.items);
        setTotal(res.total);
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError(t("Failed to reload interviews."));
        }
      } finally {
        setLoading(false);
      }
    },
    [status, email, t],
  );

  // Debounce email search or fetch on status change
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    // Reset page to 1 on filter criteria change
    setPage(1);
    const delayDebounce = setTimeout(() => {
      loadRecords(1);
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [status, email, loadRecords]);

  // Page change trigger
  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    loadRecords(newPage);
  };

  // Modals triggers
  const handleOpenReset = (interview: InterviewListItem) => {
    setResetTarget(interview);
    setIsResetOpen(true);
  };

  const handleOpenReschedule = (interview: InterviewListItem) => {
    setRescheduleTarget(interview);
    setIsRescheduleOpen(true);
  };

  const handleTableStatusChange = async (
    interview: InterviewListItem,
    newStatus:
      | "pending"
      | "active"
      | "completed"
      | "expired"
      | "rejected"
      | "screening_error",
  ) => {
    setLoading(true);
    try {
      await updateInterviewStatusAction(interview.id, { status: newStatus });
      await loadRecords(page);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("Failed to update status"),
      );
    } finally {
      setLoading(false);
    }
  };

  // Calculations for pagination
  const totalPages = Math.ceil(total / limit) || 1;
  const startEntry = (page - 1) * limit + 1;
  const endEntry = Math.min(page * limit, total);

  return (
    <div className="space-y-6 w-full">
      {/* Filters Panel Header */}
      <div className="admin-panel flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          {/* Email Search Box */}
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400 dark:text-zinc-500">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <input
              type="text"
              placeholder={t("Filter by candidate email...")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="admin-input"
            />
          </div>

          {/* Status Dropdown */}
          <div className="w-full sm:w-48">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="admin-form-input cursor-pointer h-10 !py-0"
            >
              <option value="">{t("All Statuses")}</option>
              <option value="pending">{t("Pending")}</option>
              <option value="active">{t("Active")}</option>
              <option value="completed">{t("Completed")}</option>
              <option value="expired">{t("Expired")}</option>
              <option value="rejected">{t("Rejected")}</option>
              <option value="screening_error">{t("Screening Error")}</option>
            </select>
          </div>
        </div>

        {/* Schedule Interview Button */}
        {/* <div>
          <button
            onClick={() => setIsCreateOpen(true)}
            type="button"
            className="admin-btn-primary w-full sm:w-auto"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            {t("Schedule Interview")}
          </button>
        </div> */}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 text-rose-600 text-sm font-semibold border border-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/50">
          {t("Error loading interviews: ")} {error}
        </div>
      )}

      {/* Grid Table Container */}
      <div className="relative">
        {loading ? (
          <div className="opacity-60 transition-opacity">
            <InterviewTable
              items={items}
              onDelete={handleOpenReset}
              onReschedule={handleOpenReschedule}
              onStatusChange={handleTableStatusChange}
            />
            {/* Spinning Indicator */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-10 h-10 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center shadow-lg">
                <svg
                  className="animate-spin h-5 w-5 text-zinc-900 dark:text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
              </div>
            </div>
          </div>
        ) : (
          <InterviewTable
            items={items}
            onDelete={handleOpenReset}
            onReschedule={handleOpenReschedule}
            onStatusChange={handleTableStatusChange}
          />
        )}
      </div>

      {/* Pagination Footer */}
      {items.length > 0 && (
        <div className="admin-panel flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between px-6 py-4">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">
            {t("Showing")}{" "}
            <strong className="text-zinc-900 dark:text-white">
              {startEntry}
            </strong>{" "}
            {t("to")}{" "}
            <strong className="text-zinc-900 dark:text-white">
              {endEntry}
            </strong>{" "}
            {t("of")}{" "}
            <strong className="text-zinc-900 dark:text-white">{total}</strong>{" "}
            {t("interviews")}
          </div>

          <div className="flex gap-2 justify-end">
            <button
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1 || loading}
              type="button"
              className="admin-btn-secondary"
            >
              {t("Previous")}
            </button>
            <button
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= totalPages || loading}
              type="button"
              className="admin-btn-secondary"
            >
              {t("Next")}
            </button>
          </div>
        </div>
      )}

      {/* Modals & Dialogs */}
      {isCreateOpen && (
        <CreateInterviewDialog
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onSuccess={() => loadRecords(1)}
          jobProfiles={jobProfiles}
          candidates={candidates}
        />
      )}

      {isResetOpen && (
        <ResetInterviewDialog
          isOpen={isResetOpen}
          onClose={() => {
            setIsResetOpen(false);
            setResetTarget(null);
          }}
          onSuccess={() => loadRecords(page)}
          interviewId={resetTarget?.id || null}
          candidateName={resetTarget?.candidate?.full_name || ""}
        />
      )}

      {isRescheduleOpen && rescheduleTarget && (
        <RescheduleInterviewDialog
          isOpen={isRescheduleOpen}
          onClose={() => {
            setIsRescheduleOpen(false);
            setRescheduleTarget(null);
          }}
          onSuccess={() => loadRecords(page)}
          interviewId={rescheduleTarget.id}
          candidateName={rescheduleTarget.candidate?.full_name || ""}
          currentScheduledAt={rescheduleTarget.scheduled_at}
        />
      )}
    </div>
  );
}

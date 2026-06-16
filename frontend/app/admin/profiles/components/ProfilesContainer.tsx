"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  listJobProfilesAction,
  JobProfilesListResponse,
  JobProfileResponse,
} from "../actions";
import ProfilesTable from "./ProfilesTable";
import CreateProfileDialog from "./CreateProfileDialog";
import EditProfileDialog from "./EditProfileDialog";
import ProfileDetailModal from "./ProfileDetailModal";
import DeactivateProfileDialog from "./DeactivateProfileDialog";
import { useTranslation } from "@/context/LanguageContext";

interface ProfilesContainerProps {
  initialData: JobProfilesListResponse;
  hidePartnerSelect?: boolean;
}

export default function ProfilesContainer({
  initialData,
  hidePartnerSelect = false,
}: ProfilesContainerProps) {
  const { t } = useTranslation();
  const router = useRouter();
  // Search & Pagination States
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;
  const [includeInactive, setIncludeInactive] = useState(false);

  // Grid Data States
  const [items, setItems] = useState<JobProfileResponse[]>(initialData.items);
  const [total, setTotal] = useState(initialData.total);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modals Visibility States
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDeactivateOpen, setIsDeactivateOpen] = useState(false);

  // Modals Targets
  const [editTarget, setEditTarget] = useState<JobProfileResponse | null>(null);
  const [detailTarget, setDetailTarget] = useState<JobProfileResponse | null>(
    null,
  );
  const [deactivateTarget, setDeactivateTarget] =
    useState<JobProfileResponse | null>(null);

  // Ref to prevent initial fetch on mount
  const isInitialMount = useRef(true);

  // Fetch profiles based on page & search query parameters
  const loadRecords = useCallback(
    async (targetPage: number, incInactive: boolean) => {
      setLoading(true);
      setError(null);
      try {
        const offset = (targetPage - 1) * limit;
        const res = await listJobProfilesAction({
          q: q.trim() || undefined,
          limit,
          offset,
          include_inactive: incInactive,
        });
        setItems(res.items);
        setTotal(res.total);
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError(t("Failed to load job profiles."));
        }
      } finally {
        setLoading(false);
      }
    },
    [q, t],
  );

  // Debounce input search query or trigger load on changes
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    setPage(1);
    const delayDebounce = setTimeout(() => {
      loadRecords(1, includeInactive);
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [q, includeInactive, loadRecords]);

  // Pagination page click trigger
  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    loadRecords(newPage, includeInactive);
  };

  // Modals Opening Triggers
  const handleOpenDetail = (profile: JobProfileResponse) => {
    if (hidePartnerSelect) {
      router.push(`/interviewer/profiles/${profile.uuid}`);
      return;
    }
    setDetailTarget(profile);
    setIsDetailOpen(true);
  };

  const handleOpenEdit = (profile: JobProfileResponse) => {
    if (hidePartnerSelect) {
      router.push(`/interviewer/profiles/${profile.uuid}`);
      return;
    }
    setEditTarget(profile);
    setIsEditOpen(true);
  };

  const handleOpenDeactivate = (profile: JobProfileResponse) => {
    setDeactivateTarget(profile);
    setIsDeactivateOpen(true);
  };

  // Detail modal trigger bridges
  const handleDetailEditBridge = (profile: JobProfileResponse) => {
    setIsDetailOpen(false);
    handleOpenEdit(profile);
  };

  const handleDetailDeactivateBridge = (profile: JobProfileResponse) => {
    setIsDetailOpen(false);
    handleOpenDeactivate(profile);
  };

  // Calculations for pagination footer
  const totalPages = Math.ceil(total / limit) || 1;
  const startEntry = (page - 1) * limit + 1;
  const endEntry = Math.min(page * limit, total);

  return (
    <div className="space-y-6 w-full">
      {/* Filters & Actions Panel */}
      <div className="admin-panel flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-1">
          {/* Search input box */}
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
              placeholder={t("Search profiles by title...")}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="admin-input"
            />
          </div>

          {/* Toggle include inactive checkbox */}
          <label className="flex items-center gap-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeInactive}
              onChange={(e) => {
                const checked = e.target.checked;
                setIncludeInactive(checked);
                setPage(1);
                loadRecords(1, checked);
              }}
              className="rounded border-zinc-350 text-emerald-600 focus:ring-emerald-500 dark:border-zinc-700 dark:bg-zinc-800 h-4 w-4"
            />
            <span>{t("Show Inactive / Trashed Profiles")}</span>
          </label>
        </div>

        {/* Create Profile Action Button */}
        <div>
          <button
            onClick={() => {
              if (hidePartnerSelect) {
                router.push("/interviewer/profiles/new");
              } else {
                setIsCreateOpen(true);
              }
            }}
            type="button"
            className="admin-btn-primary w-full sm:w-auto"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 4.5v15m7.5-7.5h-15"
              />
            </svg>
            {t("Create Profile")}
          </button>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 text-rose-600 text-sm font-semibold border border-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/50">
          {t("Error loading profiles: ")} {error}
        </div>
      )}

      {/* Table Container */}
      <div className="relative">
        {loading ? (
          <div className="opacity-60 transition-opacity">
            <ProfilesTable
              items={items}
              onViewDetails={handleOpenDetail}
              onEdit={handleOpenEdit}
              onDeactivate={handleOpenDeactivate}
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
          <ProfilesTable
            items={items}
            onViewDetails={handleOpenDetail}
            onEdit={handleOpenEdit}
            onDeactivate={handleOpenDeactivate}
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
            {t("profiles")}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(page - 1)}
              disabled={page === 1}
              className="admin-btn-secondary"
            >
              {t("Previous")}
            </button>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 px-2 font-medium">
              {t("Page {page} of {totalPages}")
                .replace("{page}", String(page))
                .replace("{totalPages}", String(totalPages))}
            </div>
            <button
              onClick={() => handlePageChange(page + 1)}
              disabled={page === totalPages}
              className="admin-btn-secondary"
            >
              {t("Next")}
            </button>
          </div>
        </div>
      )}

      {/* CRUD dialog modals */}
      <CreateProfileDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={() => loadRecords(page, includeInactive)}
        hidePartnerSelect={hidePartnerSelect}
      />

      <EditProfileDialog
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setEditTarget(null);
        }}
        onSuccess={() => loadRecords(page, includeInactive)}
        target={editTarget}
        hidePartnerSelect={hidePartnerSelect}
      />

      <ProfileDetailModal
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setDetailTarget(null);
        }}
        target={detailTarget}
        onEditTrigger={handleDetailEditBridge}
        onDeactivateTrigger={handleDetailDeactivateBridge}
      />

      <DeactivateProfileDialog
        isOpen={isDeactivateOpen}
        onClose={() => {
          setIsDeactivateOpen(false);
          setDeactivateTarget(null);
        }}
        onSuccess={() => loadRecords(1, includeInactive)} // Reset back to page 1 on deletion
        target={deactivateTarget}
      />
    </div>
  );
}

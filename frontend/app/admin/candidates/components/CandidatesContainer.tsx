"use client";

import React, { useState } from "react";
import { UserResponse } from "../../users/actions";
import { JobProfileResponse } from "../../interviews/actions";
import CreateInterviewDialog from "../../interviews/components/CreateInterviewDialog";
import CandidatesTable from "./CandidatesTable";
import CreateCandidateDialog from "./CreateCandidateDialog";
import EditCandidateDialog from "./EditCandidateDialog";
import DeleteCandidateDialog from "./DeleteCandidateDialog";
import { useTranslation } from "@/context/LanguageContext";

interface CandidatesContainerProps {
  initialCandidates: UserResponse[];
  jobProfiles: JobProfileResponse[];
}

export default function CandidatesContainer({
  initialCandidates,
  jobProfiles,
}: CandidatesContainerProps) {
  const { t } = useTranslation();
  const [candidates, setCandidates] = useState<UserResponse[]>(initialCandidates);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<UserResponse | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const handleCreateSuccess = (newCandidate: UserResponse) => {
    // Candidates role details are resolved by backend user responses
    const candidateWithRole = {
      ...newCandidate,
      role: { id: newCandidate.role_id, name: "Candidate", description: "Job Candidate undergoing interviews" },
    };
    setCandidates((prev) => [candidateWithRole, ...prev]);
    showNotification(t("Candidate created successfully!"));
  };

  const handleEditSuccess = (updatedCandidate: UserResponse) => {
    const candidateWithRole = {
      ...updatedCandidate,
      role: { id: updatedCandidate.role_id, name: "Candidate", description: "Job Candidate undergoing interviews" },
    };
    setCandidates((prev) =>
      prev.map((c) => (c.id === updatedCandidate.id ? candidateWithRole : c))
    );
    showNotification(t("Candidate updated successfully!"));
  };

  const handleDeleteSuccess = (deletedId: number) => {
    setCandidates((prev) => prev.filter((c) => c.id !== deletedId));
    showNotification(t("Candidate permanently deleted."));
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 5000);
  };

  const filteredCandidates = candidates.filter(
    (c) =>
      c.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Success Notification Alert */}
      {notification && (
        <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-900/50 text-emerald-400 text-sm flex items-center justify-between animate-fade-in shadow-md">
          <div className="flex items-center gap-2">
            <span>✅</span>
            <span>{notification}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-emerald-500 hover:text-emerald-300 font-semibold"
          >
            {t("Close")}
          </button>
        </div>
      )}

      {/* Top Action & Search Bar */}
      <div className="admin-panel flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4">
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
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("Search by name or email...")}
            className="admin-input"
          />
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="admin-btn-primary"
          type="button"
        >
          {t("➕ Register Candidate")}
        </button>
      </div>

      {/* Candidates Table */}
      <CandidatesTable
        candidates={filteredCandidates}
        onEdit={(candidate) => {
          setSelectedCandidate(candidate);
          setIsEditOpen(true);
        }}
        onDelete={(candidate) => {
          setSelectedCandidate(candidate);
          setIsDeleteOpen(true);
        }}
        onSchedule={(candidate) => {
          setSelectedCandidate(candidate);
          setIsScheduleOpen(true);
        }}
      />

      {/* Create Modal */}
      <CreateCandidateDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={handleCreateSuccess}
      />

      {/* Edit Modal */}
      <EditCandidateDialog
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSuccess={handleEditSuccess}
        candidate={selectedCandidate}
      />

      {/* Delete Modal */}
      <DeleteCandidateDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onSuccess={handleDeleteSuccess}
        candidate={selectedCandidate}
      />

      {/* Schedule Modal */}
      {isScheduleOpen && selectedCandidate && (
        <CreateInterviewDialog
          isOpen={isScheduleOpen}
          onClose={() => {
            setIsScheduleOpen(false);
            setSelectedCandidate(null);
          }}
          onSuccess={() => {
            showNotification(
              t("Interview for {name} scheduled successfully!").replace("{name}", selectedCandidate.full_name)
            );
          }}
          jobProfiles={jobProfiles}
          candidates={candidates}
          fixedCandidateId={selectedCandidate.id.toString()}
        />
      )}
    </div>
  );
}

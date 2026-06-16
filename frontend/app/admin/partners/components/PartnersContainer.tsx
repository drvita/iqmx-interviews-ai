"use client";

import React, { useState } from "react";
import { useTranslation } from "@/context/LanguageContext";
import { PartnerResponse } from "../actions";
import PartnersTable from "./PartnersTable";
import CreatePartnerDialog from "./CreatePartnerDialog";
import EditPartnerDialog from "./EditPartnerDialog";
import DeletePartnerDialog from "./DeletePartnerDialog";

interface PartnersContainerProps {
  initialPartners: PartnerResponse[];
}

export default function PartnersContainer({
  initialPartners,
}: PartnersContainerProps) {
  const { t } = useTranslation();
  const [partners, setPartners] = useState<PartnerResponse[]>(initialPartners);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedPartner, setSelectedPartner] =
    useState<PartnerResponse | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const handleCreateSuccess = (newPartner: PartnerResponse) => {
    setPartners((prev) => [newPartner, ...prev]);
    showNotification(t("Partner created successfully!"));
  };

  const handleEditSuccess = (updatedPartner: PartnerResponse) => {
    setPartners((prev) =>
      prev.map((p) => (p.id === updatedPartner.id ? updatedPartner : p)),
    );
    showNotification(t("Partner updated successfully!"));
  };

  const handleDeleteSuccess = (updatedPartner: PartnerResponse) => {
    setPartners((prev) =>
      prev.map((p) => (p.id === updatedPartner.id ? updatedPartner : p)),
    );
    showNotification(t("Partner deactivated successfully."));
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 5000);
  };

  const filteredPartners = partners.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      {/* Success Notification Alert */}
      {notification && (
        <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-900/50 text-emerald-400 text-sm flex items-center justify-between animate-fade-in shadow-sm">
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
            placeholder={t("Search by name...")}
            className="admin-input"
          />
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="admin-btn-primary"
          type="button"
        >
          {t("➕ Register Partner")}
        </button>
      </div>

      {/* Partners Table */}
      <PartnersTable
        partners={filteredPartners}
        onEdit={(partner) => {
          setSelectedPartner(partner);
          setIsEditOpen(true);
        }}
        onDelete={(partner) => {
          setSelectedPartner(partner);
          setIsDeleteOpen(true);
        }}
      />

      {/* Create Modal */}
      <CreatePartnerDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={handleCreateSuccess}
      />

      {/* Edit Modal */}
      {isEditOpen && selectedPartner && (
        <EditPartnerDialog
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          onSuccess={handleEditSuccess}
          partner={selectedPartner}
        />
      )}

      {/* Delete Modal */}
      {isDeleteOpen && selectedPartner && (
        <DeletePartnerDialog
          isOpen={isDeleteOpen}
          onClose={() => setIsDeleteOpen(false)}
          onSuccess={handleDeleteSuccess}
          partner={selectedPartner}
        />
      )}
    </div>
  );
}

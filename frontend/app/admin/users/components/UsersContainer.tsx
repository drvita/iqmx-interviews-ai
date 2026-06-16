"use client";

import React, { useState } from "react";
import { useTranslation } from "@/context/LanguageContext";
import { RoleResponse, UserResponse } from "../actions";
import UsersTable from "./UsersTable";
import CreateUserDialog from "./CreateUserDialog";
import EditUserDialog from "./EditUserDialog";
import DeleteUserDialog from "./DeleteUserDialog";

interface UsersContainerProps {
  initialUsers: UserResponse[];
  roles: RoleResponse[];
}

export default function UsersContainer({ initialUsers, roles }: UsersContainerProps) {
  const { t } = useTranslation();
  const [users, setUsers] = useState<UserResponse[]>(initialUsers);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserResponse | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const handleCreateSuccess = (newUser: UserResponse) => {
    const roleObj = roles.find((r) => r.id === newUser.role_id);
    const userWithRole = { ...newUser, role: roleObj };
    setUsers((prev) => [userWithRole, ...prev]);
    showNotification(t("User created successfully!"));
  };

  const handleEditSuccess = (updatedUser: UserResponse) => {
    const roleObj = roles.find((r) => r.id === updatedUser.role_id);
    const userWithRole = { ...updatedUser, role: roleObj };
    setUsers((prev) =>
      prev.map((u) => (u.id === updatedUser.id ? userWithRole : u))
    );
    showNotification(t("User updated successfully!"));
  };

  const handleDeleteSuccess = (deletedId: number) => {
    setUsers((prev) => prev.filter((u) => u.id !== deletedId));
    showNotification(t("User permanently deleted."));
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 5000);
  };

  const filteredUsers = users.filter(
    (u) =>
      u.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Success Notification Alert */}
      {notification && (
        <div className="p-4 rounded-xl bg-emerald-955/20 border border-emerald-900/50 text-emerald-400 text-sm flex items-center justify-between animate-fade-in shadow-sm">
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
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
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
          {t("➕ Register User")}
        </button>
      </div>

      {/* Users Table */}
      <UsersTable
        users={filteredUsers}
        onEdit={(user) => {
          setSelectedUser(user);
          setIsEditOpen(true);
        }}
        onDelete={(user) => {
          setSelectedUser(user);
          setIsDeleteOpen(true);
        }}
      />

      {/* Create Modal */}
      {isCreateOpen && (
        <CreateUserDialog
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onSuccess={handleCreateSuccess}
          roles={roles}
        />
      )}

      {/* Edit Modal */}
      {isEditOpen && selectedUser && (
        <EditUserDialog
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          onSuccess={handleEditSuccess}
          user={selectedUser}
          roles={roles}
        />
      )}

      {/* Delete Modal */}
      {isDeleteOpen && selectedUser && (
        <DeleteUserDialog
          isOpen={isDeleteOpen}
          onClose={() => setIsDeleteOpen(false)}
          onSuccess={handleDeleteSuccess}
          user={selectedUser}
        />
      )}
    </div>
  );
}

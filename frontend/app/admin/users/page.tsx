import React, { Suspense } from "react";
import { listUsersAction, getRolesAction } from "./actions";
import UsersContainer from "./components/UsersContainer";
import UsersSkeleton from "./components/UsersSkeleton";
import { getTranslator } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function UsersAdminPage() {
  const { t } = await getTranslator();

  // Fetch available roles (non-candidate) first
  const roles = await getRolesAction();
  
  // Extract administrative/interviewer role IDs to filter candidates from user list
  const rolesQuery = roles.map(r => r.id).join(",");
  const initialUsers = await listUsersAction({
    limit: 100,
    skip: 0,
    roles: rolesQuery,
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">
          {t("Users Administration")}
        </h2>
        <p className="text-sm text-zinc-400">
          {t("Register and manage system administrator and interviewer accounts.")}
        </p>
      </div>

      <Suspense fallback={<UsersSkeleton />}>
        <UsersContainer initialUsers={initialUsers} roles={roles} />
      </Suspense>
    </div>
  );
}

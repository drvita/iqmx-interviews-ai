import React from "react";
import { notFound, redirect } from "next/navigation";
import { 
  getCurrentUserAction, 
  getUserProfileAction, 
  getUserCvsAction 
} from "@/app/auth/actions";
import ProfileContainer from "./components/ProfileContainer";
import { deleteIdentityAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function CandidateProfilePage() {
  const currentUser = await getCurrentUserAction();

  if (!currentUser) {
    return redirect("/auth/login");
  }

  // Preload details for SSR
  const profile = await getUserProfileAction();
  const cvs = await getUserCvsAction();

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <ProfileContainer 
        currentUser={currentUser}
        initialProfile={profile} 
        initialCvs={cvs}
        onDeleteIdentity={deleteIdentityAction}
      />
    </div>
  );
}


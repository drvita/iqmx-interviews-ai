import React from "react";
import { notFound, redirect } from "next/navigation";
import { 
  getCurrentUserAction, 
  getUserProfileAction, 
  getUserCvsAction, 
  getUserRequirementsAction 
} from "@/app/auth/actions";
import WizardContainer from "./components/WizardContainer";

export const dynamic = "force-dynamic";

export default async function CandidateWizardPage() {
  const currentUser = await getCurrentUserAction();

  if (!currentUser) {
    return redirect("/auth/login");
  }

  // Preload details for SSR
  const profile = await getUserProfileAction();
  const cvs = await getUserCvsAction();
  const requirements = await getUserRequirementsAction();

  return (
    <div className="max-w-2xl mx-auto px-6 py-12">
      <WizardContainer 
        initialProfile={profile} 
        initialCvs={cvs} 
        initialRequirements={requirements} 
      />
    </div>
  );
}

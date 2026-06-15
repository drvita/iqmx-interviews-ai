import React from "react";
import { notFound } from "next/navigation";
import InterviewerSidebarNav from "./components/InterviewerSidebarNav";
import InterviewerHeaderBreadcrumb from "./components/InterviewerHeaderBreadcrumb";
import { getCurrentUserAction } from "@/app/auth/actions";
import { getTranslator } from "@/lib/i18n";

import InterviewerLayoutClient from "./components/InterviewerLayoutClient";

interface InterviewerLayoutProps {
  children: React.ReactNode;
}

export default async function InterviewerLayout({ children }: InterviewerLayoutProps) {
  const currentUser = await getCurrentUserAction();

  if (!currentUser || currentUser.role?.name !== "Interviewer") {
    return notFound();
  }

  const { t } = await getTranslator();

  const getInitials = (name: string) => {
    if (!name) return "IG";
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  const userInitials = currentUser ? getInitials(currentUser.full_name) : "IG";
  const userName = currentUser?.full_name || "Ingeniero";
  const userRoleName = currentUser?.role?.name ? t(currentUser.role.name) : t("Interviewer");

  return (
    <InterviewerLayoutClient
      userInitials={userInitials}
      userName={userName}
      userRoleName={userRoleName}
    >
      {children}
    </InterviewerLayoutClient>
  );
}

import React from "react";
import { notFound } from "next/navigation";
import InterviewerSidebarNav from "./components/InterviewerSidebarNav";
import InterviewerHeaderBreadcrumb from "./components/InterviewerHeaderBreadcrumb";
import { getCurrentUserAction } from "@/app/auth/actions";
import { getTranslator } from "@/lib/i18n";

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
    <div className="flex flex-1 min-h-[calc(100vh-4rem)] bg-zinc-50 dark:bg-zinc-950 font-sans text-zinc-900 dark:text-zinc-50 transition-colors">
      {/* Sidebar Navigation */}
      <aside className="w-64 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col sticky top-16 h-[calc(100vh-4rem)]">
        {/* Navigation Menu */}
        <InterviewerSidebarNav />

        {/* Footer Info */}
        <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center font-semibold text-zinc-600 dark:text-zinc-350">
              {userInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p
                className="text-xs font-semibold truncate text-zinc-900 dark:text-white"
                title={userName}
              >
                {userName}
              </p>
              <p
                className="text-[10px] text-zinc-500 truncate"
                title={userRoleName}
              >
                {userRoleName}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Dashboard Window */}
      <div className="flex-1 flex flex-col min-w-0 min-h-[calc(100vh-4rem)]">
        {/* Breadcrumb Sticky Header */}
        <header className="h-12 border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md sticky top-16 z-30 flex items-center justify-between px-8">
          <InterviewerHeaderBreadcrumb />
        </header>

        {/* Main Content View */}
        <main className="flex-1 p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

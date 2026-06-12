import React from "react";
import { notFound } from "next/navigation";
import { getCurrentUserAction } from "@/app/auth/actions";

interface CandidateLayoutProps {
  children: React.ReactNode;
}

export default async function CandidateLayout({ children }: CandidateLayoutProps) {
  const currentUser = await getCurrentUserAction();

  if (!currentUser) {
    return notFound();
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-50 transition-colors flex flex-col relative overflow-hidden">
      {/* Friendly visual gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[400px] h-[400px] bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] bg-teal-500/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Main content body */}
      <main className="flex-1 w-full relative z-10">
        {children}
      </main>
    </div>
  );
}

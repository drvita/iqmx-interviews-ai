"use client";

import React, { useState } from "react";
import InterviewerSidebarNav from "./InterviewerSidebarNav";
import InterviewerHeaderBreadcrumb from "./InterviewerHeaderBreadcrumb";
import { useTranslation } from "@/context/LanguageContext";

interface InterviewerLayoutClientProps {
  children: React.ReactNode;
  userInitials: string;
  userName: string;
  userRoleName: string;
}

export default function InterviewerLayoutClient({
  children,
  userInitials,
  userName,
  userRoleName,
}: InterviewerLayoutClientProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { t } = useTranslation();

  const closeMenu = () => setIsMobileMenuOpen(false);

  return (
    <div className="flex flex-1 min-h-[calc(100vh-4rem)] bg-zinc-50 dark:bg-zinc-950 font-sans text-zinc-900 dark:text-zinc-50 transition-colors">
      {/* --- DESKTOP SIDEBAR --- */}
      <aside className="hidden lg:flex w-64 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col sticky top-16 h-[calc(100vh-4rem)]">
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

      {/* --- MOBILE DRAWER NAV --- */}
      {/* Backdrop overlay */}
      {isMobileMenuOpen && (
        <div
          onClick={closeMenu}
          className="fixed inset-0 z-40 bg-zinc-900/40 backdrop-blur-sm transition-opacity duration-300 lg:hidden"
        />
      )}

      {/* Drawer sliding panel */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 flex flex-col transform transition-transform duration-300 ease-in-out lg:hidden ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Mobile Drawer Header with Close Button */}
        <div className="p-4 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800">
          <span className="font-semibold text-sm tracking-wide text-zinc-900 dark:text-white">
            {t("Menu")}
          </span>
          <button
            onClick={closeMenu}
            className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 focus:outline-none"
            aria-label={t("Close Menu")}
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Mobile Navigation Links */}
        <InterviewerSidebarNav onClose={closeMenu} />

        {/* Mobile Footer Info */}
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
      </div>

      {/* --- MAIN CONTENT WINDOW --- */}
      <div className="flex-1 flex flex-col min-w-0 min-h-[calc(100vh-4rem)]">
        {/* Header with Hamburger button + Breadcrumbs */}
        <header className="h-12 border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md sticky top-16 z-30 flex items-center px-4 lg:px-8">
          {/* Hamburger button (visible on mobile only) */}
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-1.5 mr-3 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white lg:hidden focus:outline-none"
            aria-label={t("Open Menu")}
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>

          {/* Breadcrumbs */}
          <div className="flex-1 min-w-0">
            <InterviewerHeaderBreadcrumb />
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

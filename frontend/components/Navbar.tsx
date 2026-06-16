"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction, UserMeResponse } from "@/app/auth/actions";
import { useTranslation } from "@/context/LanguageContext";

interface NavbarProps {
  initialUser: UserMeResponse | null;
}

export default function Navbar({ initialUser }: NavbarProps) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Hide Navbar completely on the login and sign up pages
  if (
    pathname === "/login" ||
    pathname === "/auth/login" ||
    pathname === "/auth/create"
  ) {
    return null;
  }

  // Determine context and configuration based on client-side pathname
  let context: "public" | "candidate" | "admin" | "interviewer" = "public";
  if (pathname.startsWith("/candidate")) {
    context = "candidate";
  } else if (pathname.startsWith("/admin")) {
    context = "admin";
  } else if (pathname.startsWith("/interviewer")) {
    context = "interviewer";
  }

  const showBackLink = pathname.startsWith("/job-profile/");

  // Determine logo gradient and labels based on context
  let logoGradient = "from-brand-600 to-cyan-500";
  let brandText = "Interviewer AI";
  let logoHref = "/";

  if (context === "candidate") {
    logoGradient = "from-emerald-500 to-teal-600";
    brandText = `Interviewer AI - ${t("Candidate")}`;
    logoHref = "/candidate";
  } else if (context === "interviewer") {
    logoGradient = "from-emerald-600 to-teal-600";
    brandText = `Interviewer AI - ${t("Interviewer")}`;
    logoHref = "/interviewer";
  } else if (context === "admin") {
    logoGradient = "from-brand-700 to-brand-500";
    brandText = `Interviewer AI - ${t("Admin")}`;
    logoHref = "/admin";
  }

  const getInitials = (name: string) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  const profileHref =
    initialUser?.role?.name === "Candidate"
      ? "/candidate/profile"
      : initialUser?.role?.name === "Admin"
        ? "/admin/profile"
        : "/interviewer/profile";

  const currentRoleContext =
    initialUser?.role?.name === "Candidate"
      ? "candidate"
      : initialUser?.role?.name === "Interviewer"
        ? "interviewer"
        : initialUser?.role?.name === "Admin"
          ? "admin"
          : "public";

  const showGoToPortal = initialUser && context !== currentRoleContext;

  const portalHref =
    initialUser?.role?.name === "Candidate"
      ? "/candidate"
      : initialUser?.role?.name === "Interviewer"
        ? "/interviewer"
        : initialUser?.role?.name === "Admin"
          ? "/admin"
          : "/";

  return (
    <header className="border-b border-zinc-200 dark:border-zinc-900 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md sticky top-0 z-50 w-full transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Left Side: Brand Logo & Title */}
        <div className="flex items-center gap-4">
          <Link
            href={logoHref}
            className="flex items-center gap-2.5 hover:opacity-90 transition-opacity"
          >
            <div
              className={`w-8 h-8 rounded-xl bg-gradient-to-tr ${logoGradient} flex items-center justify-center font-bold text-white shadow-md`}
            >
              AI
            </div>
            <span className="font-bold text-base tracking-tight text-zinc-900 dark:text-zinc-100">
              {brandText}
            </span>
          </Link>

          {showBackLink && (
            <>
              <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 hidden sm:block" />
              <Link
                href="/"
                className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 transition-colors hidden sm:block"
              >
                ← {t("Back to Vacancies")}
              </Link>
            </>
          )}
        </div>

        {/* Right Side: Session Actions */}
        <nav className="flex items-center gap-4">
          {showBackLink && (
            <Link
              href="/"
              className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 transition-colors sm:hidden"
            >
              ← {t("Back")}
            </Link>
          )}

          {initialUser ? (
            <>
              {/* Only show "Go to Portal" button if we are not already in the active context */}
              {showGoToPortal && (
                <Link
                  href={portalHref}
                  className="btn-secondary h-8 px-3 text-[11px] flex items-center justify-center rounded-lg shadow-sm"
                >
                  {t("Go to Portal")}
                </Link>
              )}

              {/* User Avatar Circle with Context Dropdown Menu */}
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700/80 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center font-bold text-xs text-zinc-650 dark:text-zinc-350 transition-colors cursor-pointer select-none focus:outline-none"
                  title={t("User Options")}
                >
                  {getInitials(initialUser.full_name)}
                </button>

                {isMenuOpen && (
                  <div className="absolute right-0 top-11 w-48 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    {/* User Info Header */}
                    <div className="px-3.5 py-2 border-b border-zinc-100 dark:border-zinc-800/80">
                      <p className="text-xs font-bold text-zinc-800 dark:text-white truncate">
                        {initialUser.full_name}
                      </p>
                      <p
                        className="text-[9px] font-medium text-zinc-450 dark:text-zinc-550 truncate mt-0.5"
                        title={initialUser.email}
                      >
                        {initialUser.email}
                      </p>
                      <span className="inline-block px-1.5 py-0.5 mt-1.5 text-[8px] font-extrabold uppercase tracking-wider rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200/50 dark:border-zinc-700/50">
                        {t(initialUser.role?.name || "User")}
                      </span>
                    </div>

                    {/* Profile Link */}
                    <Link
                      href={profileHref}
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                    >
                      👤 {t("My Profile")}
                    </Link>

                    {/* Divider */}
                    <div className="border-t border-zinc-100 dark:border-zinc-800/80 my-1" />

                    {/* Sign Out Button */}
                    <form
                      action={logoutAction}
                      onSubmit={() => setIsMenuOpen(false)}
                    >
                      <button
                        type="submit"
                        className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-455 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors text-left cursor-pointer"
                      >
                        🚪 {t("Sign Out")}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link
              href="/auth/login"
              className="btn-secondary h-8 px-3 text-[11px] flex items-center justify-center rounded-lg shadow-sm"
            >
              {t("Sign In")}
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

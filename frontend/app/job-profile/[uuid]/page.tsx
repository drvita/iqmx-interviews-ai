import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CustomMarkdown from "@/components/CustomMarkdown";
import { getPublicJobProfileByUuidAction, PublicJobProfileResponse } from "@/app/admin/profiles/actions";
import { getCurrentUserAction } from "@/app/auth/actions";
import ApplyForm from "./components/ApplyForm";
import Footer from "@/components/Footer";

interface PageProps {
  params: Promise<{ uuid: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { uuid } = await params;
  if (!uuid) return {};
  try {
    const job = await getPublicJobProfileByUuidAction(uuid);
    return {
      title: job.title,
      description: job.short_description || job.description?.substring(0, 160) || "",
      openGraph: {
        title: job.title,
        description: job.short_description || job.description?.substring(0, 160) || "",
        type: "article",
      },
    };
  } catch {
    return {
      title: "Job Position Details",
    };
  }
}

export const revalidate = 0; // Fresh values on every load

export default async function JobDetailPage({ params }: PageProps) {
  const { uuid } = await params;

  if (!uuid) {
    notFound();
  }

  let job: PublicJobProfileResponse | null = null;

  try {
    job = await getPublicJobProfileByUuidAction(uuid);
  } catch (err) {
    console.error(`Failed to load public job profile ${uuid}:`, err);
    notFound();
  }

  const currentUser = await getCurrentUserAction();

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "Recently";
    }
  };

  return (
    <div className="bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 min-h-screen flex flex-col font-sans transition-colors">
      {/* Main Container */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          {/* Left Column: Job details */}
          <div className="lg:col-span-2 space-y-6 sm:space-y-8">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="shrink-0 badge-success">
                  Active Position
                </span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400 font-semibold">
                  Posted on {formatDate(job.created_at)}
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white leading-tight">
                {job.title}
              </h1>
            </div>

            {/* Short description banner */}
            {job.short_description && (
              <div className="p-4 rounded-xl bg-white/60 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 text-zinc-600 dark:text-zinc-350 text-sm leading-relaxed italic shadow-sm">
                &ldquo;{job.short_description}&rdquo;
              </div>
            )}

            {/* Complete Job Description */}
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-zinc-800 dark:text-zinc-200 border-b border-zinc-200 dark:border-zinc-900 pb-2">
                Job Description
              </h2>
              <div className="text-zinc-600 dark:text-zinc-400 text-sm leading-relaxed space-y-4">
                {job.description ? (
                  <CustomMarkdown>
                    {job.description}
                  </CustomMarkdown>
                ) : (
                  <p className="italic text-zinc-500">
                    No detailed description provided for this vacancy. Please register using the form on the right to apply for this position.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Apply form widget */}
          <div className="lg:col-span-1 lg:sticky lg:top-24 mt-8 lg:mt-0">
            <ApplyForm jobProfileId={job.id} jobProfileUuid={job.uuid} initialUser={currentUser} />
          </div>

        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}

import React from "react";

export default function InterviewsSkeleton() {
  return (
    <div className="space-y-6 w-full">
      {/* Filters Skeleton */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-white dark:bg-zinc-900 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          {/* Email Search Skeleton */}
          <div className="h-10 w-full sm:w-64 bg-zinc-150 dark:bg-zinc-800 rounded-lg animate-pulse" />
          {/* Status Dropdown Skeleton */}
          <div className="h-10 w-full sm:w-48 bg-zinc-150 dark:bg-zinc-800 rounded-lg animate-pulse" />
        </div>
        {/* Create Button Skeleton */}
        <div className="h-10 w-full sm:w-36 bg-zinc-200 dark:bg-zinc-800 rounded-lg animate-pulse" />
      </div>

      {/* Table Card Skeleton */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-sm">
        {/* Table Header */}
        <div className="grid grid-cols-5 gap-4 px-6 py-4 bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800">
          <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-2/3 animate-pulse" />
          <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-1/2 animate-pulse" />
          <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-1/3 animate-pulse" />
          <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-1/4 animate-pulse" />
          <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-1/3 ml-auto animate-pulse" />
        </div>

        {/* Table Rows (5 lines) */}
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="grid grid-cols-5 gap-4 px-6 py-5 items-center">
              <div className="space-y-2">
                <div className="h-4 bg-zinc-150 dark:bg-zinc-800 rounded w-4/5 animate-pulse" />
                <div className="h-3 bg-zinc-100 dark:bg-zinc-800/60 rounded w-3/5 animate-pulse" />
              </div>
              <div className="h-4 bg-zinc-150 dark:bg-zinc-800 rounded w-3/4 animate-pulse" />
              <div className="h-4 bg-zinc-150 dark:bg-zinc-800 rounded w-2/3 animate-pulse" />
              <div className="h-6 bg-zinc-100 dark:bg-zinc-800 rounded-full w-16 animate-pulse" />
              <div className="h-8 bg-zinc-150 dark:bg-zinc-800 rounded-lg w-20 ml-auto animate-pulse" />
            </div>
          ))}
        </div>

        {/* Footer Skeleton */}
        <div className="px-6 py-4 bg-zinc-50 dark:bg-zinc-900/50 border-t border-zinc-200 dark:border-zinc-800 flex justify-between items-center">
          <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-1/4 animate-pulse" />
          <div className="flex gap-2">
            <div className="h-8 w-16 bg-zinc-200 dark:bg-zinc-800 rounded animate-pulse" />
            <div className="h-8 w-16 bg-zinc-200 dark:bg-zinc-800 rounded animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}

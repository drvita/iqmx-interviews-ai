import React from "react";

export default function CandidatesSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      {/* Search and action bar skeleton */}
      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 bg-zinc-900/40 p-4 border border-zinc-800 rounded-xl">
        <div className="h-10 bg-zinc-800 rounded-lg w-full sm:w-72" />
        <div className="h-10 bg-zinc-800 rounded-lg w-full sm:w-32" />
      </div>

      {/* Table skeleton */}
      <div className="border border-zinc-800 bg-zinc-900/30 rounded-xl overflow-hidden shadow-xl">
        <div className="border-b border-zinc-800 bg-zinc-900/50 p-4 flex justify-between">
          <div className="h-4 bg-zinc-800 rounded w-1/4" />
          <div className="h-4 bg-zinc-800 rounded w-1/6" />
          <div className="h-4 bg-zinc-800 rounded w-1/6" />
          <div className="h-4 bg-zinc-800 rounded w-1/12" />
        </div>
        <div className="p-4 space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex justify-between items-center py-2 border-b border-zinc-800/40 last:border-0">
              <div className="space-y-2 w-1/4">
                <div className="h-4 bg-zinc-800 rounded w-3/4" />
                <div className="h-3 bg-zinc-800/60 rounded w-1/2" />
              </div>
              <div className="h-4 bg-zinc-800 rounded w-1/6" />
              <div className="h-6 bg-zinc-800 rounded-full w-20" />
              <div className="flex gap-2 w-1/12 justify-end">
                <div className="h-8 bg-zinc-800 rounded-lg w-8" />
                <div className="h-8 bg-zinc-800 rounded-lg w-8" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

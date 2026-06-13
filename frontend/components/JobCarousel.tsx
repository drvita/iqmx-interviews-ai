"use client";

import React, { useRef, useState, useCallback, useEffect } from "react";
import Link from "next/link";
import { useTranslation } from "@/context/LanguageContext";

export interface JobCardData {
  uuid: string;
  title: string;
  short_description: string | null;
  created_at: string;
  tag?: string | null;
}

interface JobCarouselProps {
  jobs: JobCardData[];
}

const TAG_STYLES: Record<string, string> = {
  ending_soon:
    "bg-rose-100/80 dark:bg-rose-950/60 text-rose-800 dark:text-rose-400 border-rose-200/50 dark:border-rose-900/40",
  hot: "bg-orange-100/80 dark:bg-orange-950/60 text-orange-800 dark:text-orange-400 border-orange-200/50 dark:border-orange-900/40",
  new: "bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-400 border-emerald-200/50 dark:border-emerald-900/40",
  premium:
    "bg-brand-100/80 dark:bg-brand-950/60 text-brand-800 dark:text-brand-400 border-brand-200/50 dark:border-brand-900/40",
};

function formatDate(dateStr: string, lang: string) {
  try {
    return new Date(dateStr).toLocaleDateString(lang === "es" ? "es-ES" : "en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export default function JobCarousel({ jobs }: JobCarouselProps) {
  const { t, lang } = useTranslation();
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  // Determine scroll amount (one card width)
  const scroll = useCallback((dir: "prev" | "next") => {
    const el = trackRef.current;
    if (!el) return;
    // Find first child width including gap
    const child = el.firstElementChild as HTMLElement | null;
    const gap = 24; // gap-6 = 1.5rem = 24px
    const amount = child ? child.offsetWidth + gap : el.clientWidth / 3;
    el.scrollBy({ left: dir === "next" ? amount : -amount, behavior: "smooth" });
  }, []);

  const checkButtons = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    checkButtons();
    el.addEventListener("scroll", checkButtons, { passive: true });
    const ro = new ResizeObserver(checkButtons);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", checkButtons);
      ro.disconnect();
    };
  }, [checkButtons]);

  if (jobs.length === 0) {
    return (
      <div className="text-center py-20 bg-zinc-100/50 dark:bg-zinc-900/20 border border-zinc-200 dark:border-zinc-900 rounded-2xl max-w-xl mx-auto px-6">
        <div className="w-12 h-12 rounded-full bg-zinc-200 dark:bg-zinc-900 flex items-center justify-center text-zinc-500 mx-auto mb-4">
          💼
        </div>
        <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-200">
          {t("No active vacancies found")}
        </h3>
        <p className="text-xs text-zinc-500 mt-1 max-w-xs mx-auto leading-relaxed">
          {t("We don't have any open job positions right now. Please check back later or contact your recruiter.")}
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Prev button */}
      <button
        onClick={() => scroll("prev")}
        disabled={!canPrev}
        aria-label={t("Previous")}
        className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-9 h-9 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-md flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-white disabled:opacity-0 disabled:pointer-events-none transition-all"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
      </button>

      {/* Scrollable track */}
      <div
        ref={trackRef}
        className="flex gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {jobs.map((job) => {
          const tagStyle = job.tag ? TAG_STYLES[job.tag] : null;
          return (
            <Link
              key={job.uuid}
              href={`/job-profile/${job.uuid}`}
              className="snap-start shrink-0 w-[calc(100%-2rem)] sm:w-[calc(50%-12px)] md:w-[calc(33.333%-16px)] panel hover:border-zinc-300 dark:hover:border-zinc-700 hover:-translate-y-0.5 hover:shadow-lg flex flex-col justify-between group cursor-pointer"
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-3 mb-4">
                  <h3 className="font-bold text-zinc-900 dark:text-zinc-100 text-base group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors leading-tight">
                    {job.title}
                  </h3>
                  {tagStyle && (
                    <span className={`shrink-0 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${tagStyle}`}>
                      {t(job.tag === "ending_soon" ? "Ending soon" : job.tag === "hot" ? "Hot" : job.tag === "new" ? "New" : "Premium")}
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed mb-6 line-clamp-2">
                  {job.short_description || t("Explore and apply to this job role by initiating the voice interviewer evaluation.")}
                </p>
              </div>
              {/* Footer */}
              <div className="flex items-center justify-between pt-4 border-t border-zinc-100 dark:border-zinc-900/80 mt-auto text-[11px]">
                <span className="text-zinc-450 dark:text-zinc-500 font-semibold">
                  {t("Posted on")} {formatDate(job.created_at, lang)}
                </span>
                <div className="flex items-center gap-1 text-brand-600 dark:text-brand-400 font-bold group-hover:text-brand-500 transition-colors">
                  <span>{t("Details")}</span>
                  <svg className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                  </svg>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Next button */}
      <button
        onClick={() => scroll("next")}
        disabled={!canNext}
        aria-label={t("Next")}
        className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-9 h-9 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-md flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-white disabled:opacity-0 disabled:pointer-events-none transition-all"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
      </button>
    </div>
  );
}

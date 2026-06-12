"use client";

import React, { useState, useEffect, useRef } from "react";
import { getInterviewMessagesAction, InterviewMessageResponse } from "../../actions";
import { useTranslation } from "@/context/LanguageContext";

interface MessageHistoryProps {
  interviewId: number;
}

export default function MessageHistory({ interviewId }: MessageHistoryProps) {
  const { t, lang } = useTranslation();
  const [messages, setMessages] = useState<InterviewMessageResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Load next page of older messages (prepends them)
  const loadMoreMessages = async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      const res = await getInterviewMessagesAction(interviewId, {
        limit: 20,
        offset: messages.length,
      });
      const newItems = [...res.items].reverse();
      setMessages((prev) => [...newItems, ...prev]);
      setHasMore(res.total > messages.length + res.items.length);
    } catch (err) {
      console.error("Failed to load older messages:", err);
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    const loadInitial = async () => {
      setLoading(true);
      try {
        const res = await getInterviewMessagesAction(interviewId, {
          limit: 20,
          offset: 0,
        });
        const newItems = [...res.items].reverse();
        setMessages(newItems);
        setHasMore(res.total > res.items.length);
        setInitialLoaded(true);
      } catch (err) {
        console.error("Failed to load initial messages:", err);
      } finally {
        setLoading(false);
      }
    };
    loadInitial();
  }, [interviewId]);

  // Scroll to bottom on initial load completion
  useEffect(() => {
    if (initialLoaded && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [initialLoaded]);

  // Handle scrolling to the top to load older messages
  const handleScroll = () => {
    if (!containerRef.current || loading || !hasMore) return;
    const { scrollTop } = containerRef.current;
    
    // Trigger when scrolled close to the top
    if (scrollTop < 25) {
      const previousScrollHeight = containerRef.current.scrollHeight;
      
      loadMoreMessages().then(() => {
        // Adjust scroll position after messages prepended
        if (containerRef.current) {
          const newScrollHeight = containerRef.current.scrollHeight;
          containerRef.current.scrollTop = newScrollHeight - previousScrollHeight;
        }
      });
    }
  };

  const formatMessageTime = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleTimeString(lang === "es" ? "es-ES" : "en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  };

  if (!initialLoaded && loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-12 text-zinc-500">
        <svg className="animate-spin h-8 w-8 text-violet-500 mb-3" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <span className="text-xs">{t("Loading conversation...")}</span>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-12 text-zinc-500 text-center space-y-2">
        <div className="w-12 h-12 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 dark:text-zinc-500 text-xl">
          💬
        </div>
        <div>
          <h4 className="text-sm font-bold text-zinc-900 dark:text-white">{t("No messages recorded")}</h4>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-xs mt-1">
            {t("This interview has not started yet or has no transcript records.")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Scroll indicator overlay */}
      {hasMore && (
        <div className="text-[10px] text-zinc-450 dark:text-zinc-500 text-center pb-2 border-b border-zinc-100 dark:border-zinc-800/40">
          {t("▲ Scroll up to load older messages")}
        </div>
      )}

      {/* Messages Scroll viewport */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto py-4 px-2 space-y-4 custom-scrollbar"
        style={{ maxHeight: "550px" }}
      >
        {loading && hasMore && (
          <div className="flex justify-center py-2">
            <svg className="animate-spin h-5 w-5 text-violet-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          </div>
        )}

        {messages.map((msg) => {
          const isAI = msg.role === "ai";
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${isAI ? "justify-start" : "justify-end"}`}
            >
              {/* Avatar on left for AI */}
              {isAI && (
                <div className="w-8 h-8 rounded-xl bg-violet-950/20 border border-violet-900/40 flex items-center justify-center text-sm shadow-sm select-none">
                  🤖
                </div>
              )}

              {/* Message Bubble Container */}
              <div className="flex flex-col max-w-[80%] space-y-1">
                {/* Role badge and timestamp */}
                <div className={`flex items-center gap-1.5 text-[10px] font-bold text-zinc-450 dark:text-zinc-500 ${isAI ? "justify-start" : "justify-end"}`}>
                  <span>{isAI ? t("Interviewer (AI)") : t("Candidate")}</span>
                  <span className="font-normal opacity-70">•</span>
                  <span className="font-normal">{formatMessageTime(msg.created_at)}</span>
                </div>

                {/* Text Bubble */}
                <div
                  className={`px-4 py-2.5 text-xs rounded-2xl shadow-sm whitespace-pre-line leading-relaxed ${
                    isAI
                      ? "bg-zinc-50 border border-zinc-100 dark:bg-zinc-900 dark:border-zinc-800 text-zinc-850 dark:text-zinc-200 rounded-tl-sm"
                      : "bg-violet-600 text-white rounded-tr-sm"
                  }`}
                >
                  {msg.content}
                </div>
              </div>

              {/* Avatar on right for Candidate */}
              {!isAI && (
                <div className="w-8 h-8 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700/60 flex items-center justify-center text-sm shadow-sm select-none">
                  👤
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

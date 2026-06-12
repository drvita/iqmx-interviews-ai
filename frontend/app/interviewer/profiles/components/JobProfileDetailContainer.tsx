"use client";

import React from "react";
import { useRouter } from "next/navigation";
import CustomMarkdown from "@/components/CustomMarkdown";
import { JobProfileResponse } from "@/app/admin/profiles/actions";
import { useTranslation } from "@/context/LanguageContext";

interface JobProfileDetailContainerProps {
  data: JobProfileResponse;
  onEdit: () => void;
}

export default function JobProfileDetailContainer({
  data,
  onEdit,
}: JobProfileDetailContainerProps) {
  const router = useRouter();
  const { t, lang } = useTranslation();

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString(lang === "es" ? "es-ES" : "en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  const formatDateOnly = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString(lang === "es" ? "es-ES" : "en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      });
    } catch {
      return dateString;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top action bar and title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <h2 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
              {data.title}
            </h2>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                data.is_active
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-450 dark:border-emerald-900/50"
                  : "bg-zinc-100 text-zinc-600 border border-zinc-200 dark:bg-zinc-900 dark:text-zinc-500 dark:border-zinc-800"
              }`}
            >
              {data.is_active ? t("Active") : t("Inactive")}
            </span>
          </div>
          <p className="text-xs text-zinc-400 dark:text-zinc-500 font-mono">
            {t("UUID")}: {data.uuid} • {t("Creado el")} {formatDate(data.created_at)}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/interviewer/profiles")}
            type="button"
            className="admin-btn-secondary"
          >
            ← {t("Volver")}
          </button>
          <button onClick={onEdit} type="button" className="admin-btn-primary">
            ✏️ {t("Edit Profile")}
          </button>
        </div>
      </div>

      {/* Main Responsive Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side Column: Basic info & Job description */}
        <div className="lg:col-span-2 space-y-6">
          {/* Section 1: Datos Básicos */}
          <div className="bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-6 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold text-zinc-400 dark:text-zinc-550 uppercase tracking-wider flex items-center gap-2">
              <span>💼</span> {t("Información Básica")}
            </h3>

            <div className="space-y-2">
              <strong className="text-xs text-zinc-400 dark:text-zinc-500 block">
                {t("Descripción Corta")}
              </strong>
              <p className="text-zinc-700 dark:text-zinc-300 text-sm leading-relaxed font-medium">
                {data.short_description ||
                  t("— Sin descripción corta registrada —")}
              </p>
            </div>
          </div>

          {/* Section 2: Descripción Completa */}
          <div className="bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-6 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold text-zinc-400 dark:text-zinc-555 uppercase tracking-wider flex items-center gap-2">
              <span>📄</span> {t("Descripción Completa de la Vacante")}
            </h3>

            <div className="space-y-2">
              <strong className="text-xs text-zinc-400 dark:text-zinc-500 block">
                {t("Detalle de Requisitos, Roles y Beneficios")}
              </strong>
              {data.description ? (
                <div className="text-zinc-750 dark:text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap prose dark:prose-invert max-w-none">
                  <CustomMarkdown>{data.description}</CustomMarkdown>
                </div>
              ) : (
                <p className="text-zinc-400 dark:text-zinc-600 text-sm italic">
                  {t("— No se proporcionó una descripción extendida —")}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right Side Column: AI Specifications & Settings */}
        <div className="space-y-6">
          {/* Section 3: Especificaciones de IA (System Prompt) */}
          <div className="bg-emerald-50/20 dark:bg-emerald-955/5 border border-emerald-100/50 dark:border-emerald-900/20 rounded-2xl p-6 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold text-emerald-700 dark:text-emerald-450 uppercase tracking-wider flex items-center gap-2">
              <span>🤖</span> {t("Especificaciones de IA (Privado)")}
            </h3>

            <div className="space-y-2">
              <p className="text-[10px] text-zinc-400 dark:text-zinc-500 leading-relaxed">
                {t(
                  "Criterios de evaluación y comportamiento del entrevistador virtual. No visible para candidatos.",
                )}
              </p>
              <div className="bg-zinc-900 dark:bg-zinc-950 p-4 rounded-xl border border-zinc-800/80 mt-2 max-h-[300px] overflow-y-auto">
                <code className="text-xs text-emerald-400 font-mono whitespace-pre-wrap block leading-relaxed">
                  {data.system_prompt}
                </code>
              </div>
            </div>
          </div>

          {/* Section 4: Parámetros del Proceso */}
          <div className="bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-6 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold text-zinc-400 dark:text-zinc-555 uppercase tracking-wider flex items-center gap-2">
              <span>⚙️</span> {t("Ajustes de la Evaluación")}
            </h3>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <span className="text-zinc-400 dark:text-zinc-500 block">
                  {t("Límite de Preguntas")}
                </span>
                <strong className="text-sm text-zinc-850 dark:text-white block font-bold">
                  {data.max_messages !== null
                    ? `${data.max_messages} ${t("preguntas")}`
                    : t("Ilimitado")}
                </strong>
              </div>

              <div className="space-y-1">
                <span className="text-zinc-400 dark:text-zinc-500 block">
                  {t("Vigencia")}
                </span>
                <strong className="text-sm text-zinc-850 dark:text-white block font-bold">
                  {data.start_at || data.end_at ? (
                    <span className="space-y-1 block">
                      {data.start_at && (
                        <span className="block text-[11px]">
                          {t("Desde")}: {formatDateOnly(data.start_at)}
                        </span>
                      )}
                      {data.end_at && (
                        <span className="block text-[11px]">
                          {t("Hasta")}: {formatDateOnly(data.end_at)}
                        </span>
                      )}
                    </span>
                  ) : (
                    t("Ilimitada")
                  )}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

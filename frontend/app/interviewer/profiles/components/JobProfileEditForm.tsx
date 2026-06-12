"use client";

import React, { useState } from "react";
import { updateJobProfileAction, JobProfileResponse } from "@/app/admin/profiles/actions";
import { useTranslation } from "@/context/LanguageContext";

interface JobProfileEditFormProps {
  data: JobProfileResponse;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function JobProfileEditForm({
  data,
  onSuccess,
  onCancel,
}: JobProfileEditFormProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState(data.title || "");
  const [shortDescription, setShortDescription] = useState(data.short_description || "");
  const [description, setDescription] = useState(data.description || "");
  const [systemPrompt, setSystemPrompt] = useState(data.system_prompt || "");
  const [maxMessages, setMaxMessages] = useState<number | "">(
    data.max_messages !== null && data.max_messages !== undefined ? data.max_messages : ""
  );
  const [startDate, setStartDate] = useState(
    data.start_at ? data.start_at.split("T")[0] : ""
  );
  const [endDate, setEndDate] = useState(
    data.end_at ? data.end_at.split("T")[0] : ""
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
      e.preventDefault();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError(t("Title is required."));
      return;
    }
    if (!systemPrompt.trim()) {
      setError(t("AI Specifications (system prompt) are required."));
      return;
    }

    // Date Validations
    if (startDate && startDate !== (data.start_at ? data.start_at.split("T")[0] : "")) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const start = new Date(startDate + "T00:00:00");
      if (start < today) {
        setError(t("La fecha de inicio no puede estar en el pasado."));
        return;
      }
    }

    if (endDate && endDate !== (data.end_at ? data.end_at.split("T")[0] : "")) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const end = new Date(endDate + "T23:59:59");
      if (end < today) {
        setError(t("La fecha de vencimiento no puede estar en el pasado."));
        return;
      }
    }

    if (startDate && endDate) {
      const start = new Date(startDate + "T00:00:00");
      const end = new Date(endDate + "T23:59:59");
      if (end < start) {
        setError(t("La fecha de vencimiento (fin) no puede ser menor que la fecha de inicio."));
        return;
      }
    }

    setLoading(true);

    try {
      await updateJobProfileAction(data.id, {
        title: title.trim(),
        short_description: shortDescription.trim() || null,
        description: description.trim() || null,
        system_prompt: systemPrompt.trim(),
        max_messages: maxMessages !== "" ? Number(maxMessages) : null,
        start_at: startDate ? new Date(startDate + "T00:00:00").toISOString() : null,
        end_at: endDate ? new Date(endDate + "T23:59:59").toISOString() : null,
      });

      onSuccess();
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(t("An unexpected error occurred."));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header section */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-5">
        <h2 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
          {t("Edit Job Profile Template")}
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          {t("Modifique los campos correspondientes a la plantilla del puesto por secciones lógicas.")}
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 text-xs font-semibold dark:bg-rose-950/20 dark:border-rose-900/50 dark:text-rose-400">
          ⚠️ {error}
        </div>
      )}

      <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="space-y-6">
        <fieldset disabled={loading} className="space-y-6 border-0 p-0 m-0">
        
        {/* Main Grid: Form sections on the left, hints on the right */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Column: Input Fields */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Card 1: Datos Básicos */}
            <div className="bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-6 space-y-4 shadow-sm">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white border-b border-zinc-150 dark:border-zinc-800 pb-2">
                {t("1. Información Básica")}
              </h3>

              {/* Title */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                  {t("Title *")}
                </label>
                <input
                  type="text"
                  placeholder={t("Ej. Auxiliar de Intendencia o Recepcionista")}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="admin-form-input text-sm"
                />
              </div>

              {/* Short Description */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                  {t("Short Description (Optional)")}
                </label>
                <input
                  type="text"
                  placeholder={t("Ej. Buscamos chofer con licencia vigente para entregas en CDMX.")}
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  className="admin-form-input text-sm"
                />
              </div>
            </div>

            {/* Card 2: Descripción Extendida */}
            <div className="bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-6 space-y-4 shadow-sm">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white border-b border-zinc-150 dark:border-zinc-800 pb-2">
                {t("2. Descripción Completa de la Vacante")}
              </h3>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                  {t("Description (Optional)")}
                </label>
                <textarea
                  placeholder={t("Mencione las tareas del día a día, la zona de trabajo, el horario laboral, los requisitos mínimos (secundaria terminada, licencia mercantil) y las prestaciones ofrecidas...")}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={8}
                  className="admin-form-input text-sm resize-none"
                />
              </div>
            </div>
          </div>

          {/* Right Column: AI Prompt & Parameters */}
          <div className="space-y-6">
            
            {/* Card 3: Especificaciones de IA */}
            <div className="bg-emerald-50/10 dark:bg-emerald-955/5 border border-emerald-100/30 dark:border-emerald-900/20 rounded-2xl p-6 space-y-4 shadow-sm">
              <h3 className="text-sm font-bold text-emerald-700 dark:text-emerald-450 border-b border-emerald-100/40 dark:border-emerald-900/20 pb-2 flex items-center gap-1.5">
                <span>🤖</span> {t("3. Especificaciones de la IA *")}
              </h3>

              {/* System Prompt */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-semibold text-zinc-450 dark:text-zinc-500 uppercase tracking-wider">
                  {t("System Prompt Confidencial")}
                </label>
                <textarea
                  placeholder={t("Ej. Evalúa si tiene trato amable con el cliente, pregúntale sobre su experiencia manejando conmutadores, o haz una simulación sobre cómo reaccionaría ante una entrega de mercancía retrasada...")}
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  required
                  rows={10}
                  className="admin-form-input text-xs font-mono"
                />
                <p className="text-[10px] text-zinc-450 dark:text-zinc-500 leading-relaxed mt-1">
                  {t("Este prompt determina las preguntas y criterios de evaluación. Los candidatos NO lo ven.")}
                </p>
              </div>
            </div>

            {/* Card 4: Configuración */}
            <div className="bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-6 space-y-4 shadow-sm">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white border-b border-zinc-150 dark:border-zinc-800 pb-2 flex items-center gap-1.5">
                <span>⚙️</span> {t("4. Ajustes del Proceso")}
              </h3>

              {/* Max Messages */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                  {t("Max Questions Limit (Optional)")}
                </label>
                <input
                  type="number"
                  placeholder={t("e.g. 10")}
                  value={maxMessages}
                  onChange={(e) => setMaxMessages(e.target.value === "" ? "" : Number(e.target.value))}
                  min={1}
                  className="admin-form-input text-sm"
                />
              </div>

              {/* Start Date */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                  {t("Start Date (Optional)")}
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="admin-form-input text-sm"
                />
              </div>

              {/* End Date */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                  {t("End Date (Optional)")}
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="admin-form-input text-sm"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-end gap-3 pt-6 border-t border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="admin-btn-secondary"
          >
            {t("Cancel")}
          </button>
          
          <button
            type="submit"
            disabled={loading || !title.trim() || !systemPrompt.trim()}
            className="admin-btn-primary min-w-[140px]"
          >
            {loading ? (
              <span className="flex items-center gap-1">
                <svg className="animate-spin h-3.5 w-3.5 text-current" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                {t("Saving...")}
              </span>
            ) : (
              t("Save Changes")
            )}
          </button>
        </div>
        </fieldset>
      </form>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { createJobProfileAction } from "@/app/admin/profiles/actions";
import { useTranslation } from "@/context/LanguageContext";

export default function JobProfileCreateWizard() {
  const router = useRouter();
  const { t } = useTranslation();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [maxMessages, setMaxMessages] = useState<number | "">("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const stepsCount = 4;

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      if (!title.trim()) {
        setError(t("Title is required."));
        return;
      }
    }
    if (step === 3) {
      if (!systemPrompt.trim()) {
        setError(t("AI Specifications (system prompt) are required."));
        return;
      }
    }
    if (step < stepsCount) {
      setStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    setError(null);
    if (step > 1) {
      setStep((prev) => prev - 1);
    }
  };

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
      setStep(1);
      return;
    }
    if (!systemPrompt.trim()) {
      setError(t("AI Specifications (system prompt) are required."));
      setStep(3);
      return;
    }

    // Date Validations
    if (startDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const start = new Date(startDate + "T00:00:00");
      if (start < today) {
        setError(t("La fecha de inicio no puede estar en el pasado."));
        setStep(4);
        return;
      }
    }

    if (endDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const end = new Date(endDate + "T23:59:59");
      if (end < today) {
        setError(t("La fecha de vencimiento no puede estar en el pasado."));
        setStep(4);
        return;
      }
    }

    if (startDate && endDate) {
      const start = new Date(startDate + "T00:00:00");
      const end = new Date(endDate + "T23:59:59");
      if (end < start) {
        setError(t("La fecha de vencimiento (fin) no puede ser menor que la fecha de inicio."));
        setStep(4);
        return;
      }
    }

    setLoading(true);

    try {
      await createJobProfileAction({
        title: title.trim(),
        short_description: shortDescription.trim() || null,
        description: description.trim() || null,
        system_prompt: systemPrompt.trim(),
        max_messages: maxMessages !== "" ? Number(maxMessages) : null,
        start_at: startDate ? new Date(startDate + "T00:00:00").toISOString() : null,
        end_at: endDate ? new Date(endDate + "T23:59:59").toISOString() : null,
      });

      router.push("/interviewer/profiles");
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(t("An unexpected error occurred."));
      }
      setLoading(false);
    }
  };

  const getStepHelperContent = () => {
    switch (step) {
      case 1:
        return {
          title: t("Paso 1: Datos Básicos"),
          subtitle: t("Identificación y Visibilidad"),
          emoji: "💡",
          suggestions: [
            {
              field: t("Título del puesto"),
              text: t("Defina el nombre del puesto de forma clara y sencilla (por ejemplo, 'Auxiliar de Intendencia' o 'Recepcionista Bilingüe'). Evite siglas o términos complejos de oficina. Este es el principal título que verán los candidatos."),
            },
            {
              field: t("Descripción corta"),
              text: t("Es una breve oración (1 o 2 renglones) que resume el puesto para mostrarse en el portal público de vacantes y búsquedas rápidas. Optimícela para llamar la atención."),
            },
          ],
        };
      case 2:
        return {
          title: t("Paso 2: Descripción Completa"),
          subtitle: t("Detalles del Rol y Requisitos"),
          emoji: "📝",
          suggestions: [
            {
              field: t("Actividades y Requisitos"),
              text: t("Especifique claramente qué actividades hará en el día a día (por ejemplo: limpieza de áreas comunes, entrega de mercancía, atención de conmutador) y qué requiere del candidato (licencia de conducir tipo A, secundaria terminada). Esto ayuda a la IA a guiar la entrevista."),
            },
            {
              field: t("Horarios y Beneficios"),
              text: t("Mencione el sueldo mensual ofrecido, el horario laboral (por ejemplo, de lunes a viernes de 9 a 6) y las prestaciones (IMSS, vales de despensa, caja de ahorro)."),
            },
          ],
        };
      case 3:
        return {
          title: t("Paso 3: Especificaciones de la IA"),
          subtitle: t("Guías del Entrevistador Virtual"),
          emoji: "🤖",
          suggestions: [
            {
              field: t("¿Qué son las especificaciones?"),
              text: t("Este campo dicta cómo se comportará la IA con el candidato. A diferencia de la descripción del puesto, esta sección es CONFIDENCIAL; los candidatos nunca la verán."),
            },
            {
              field: t("Sugerencias de guía"),
              text: t("Indique a la IA qué cualidades o habilidades evaluar (por ejemplo: 'evalúa su facilidad de palabra y trato amable, pregúntale por sus rutas y tiempos de transporte habituales, o simula la llamada de un cliente molesto para ver cómo reacciona')."),
            },
          ],
        };
      case 4:
        return {
          title: t("Paso 4: Configuraciones"),
          subtitle: t("Límites del Proceso de Evaluación"),
          emoji: "⚙️",
          suggestions: [
            {
              field: t("Límite de preguntas"),
              text: t("Determine cuántas preguntas le hará la IA al candidato. Para puestos generales o de servicios, de 8 a 10 preguntas son ideales para una entrevista rápida de 10 a 15 minutos."),
            },
          ],
        };
      default:
        return null;
    }
  };

  const helper = getStepHelperContent();

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Wizard Header */}
      <div className="flex flex-col gap-2">
        <h2 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
          {t("Configure New Job Profile")}
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {t("Cree una nueva plantilla guiada paso a paso para configurar los parámetros de evaluación de la IA.")}
        </p>
      </div>

      {/* Progress Indicators */}
      <div className="relative flex items-center justify-between max-w-xl mx-auto px-4">
        {/* Step Line */}
        <div className="absolute left-[10%] right-[10%] top-1/2 -translate-y-1/2 h-[2px] bg-zinc-200 dark:bg-zinc-800 -z-10">
          <div 
            className="h-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${((step - 1) / (stepsCount - 1)) * 100}%` }}
          />
        </div>

        {/* Individual Step Circles */}
        {Array.from({ length: stepsCount }).map((_, index) => {
          const currentStepIdx = index + 1;
          const isCompleted = step > currentStepIdx;
          const isActive = step === currentStepIdx;

          return (
            <button
              key={index}
              type="button"
              disabled={loading}
              onClick={() => {
                if (currentStepIdx < step || (currentStepIdx === 2 && title.trim()) || (currentStepIdx === 3 && title.trim()) || (currentStepIdx === 4 && title.trim() && systemPrompt.trim())) {
                  setStep(currentStepIdx);
                }
              }}
              className={`flex flex-col items-center gap-2 focus:outline-none group ${
                loading ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
              }`}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-350 ${
                  isActive
                    ? "bg-emerald-600 text-white ring-4 ring-emerald-500/20 shadow-md shadow-emerald-500/10"
                    : isCompleted
                    ? "bg-emerald-500 text-white"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 border border-zinc-200 dark:border-zinc-700/50"
                }`}
              >
                {isCompleted ? "✓" : currentStepIdx}
              </div>
              <span
                className={`text-[9px] font-bold uppercase tracking-wider transition-colors duration-300 ${
                  isActive
                    ? "text-emerald-600 dark:text-emerald-505"
                    : isCompleted
                    ? "text-emerald-500"
                    : "text-zinc-400 dark:text-zinc-500"
                }`}
              >
                {currentStepIdx === 1
                  ? t("Básicos")
                  : currentStepIdx === 2
                  ? t("Descripción")
                  : currentStepIdx === 3
                  ? t("Especificaciones")
                  : t("Ajustes")}
              </span>
            </button>
          );
        })}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 text-xs font-semibold dark:bg-rose-950/20 dark:border-rose-900/50 dark:text-rose-400">
          ⚠️ {error}
        </div>
      )}

      {/* Main Grid: Form (Left) & Suggestions (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Side: Form Container */}
        <div className="lg:col-span-8 bg-white/80 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-6 sm:p-8 shadow-sm backdrop-blur-md">
          <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="space-y-6">
            <fieldset disabled={loading} className="space-y-6 border-0 p-0 m-0">
            
            {/* STEP 1: Basic Info */}
            {step === 1 && (
              <div className="space-y-5 animate-slide-in">
                <h3 className="text-base font-bold text-zinc-900 dark:text-white border-b border-zinc-150 dark:border-zinc-800 pb-2">
                  {t("Step 1: Position Basics")}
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
            )}

            {/* STEP 2: Full Description */}
            {step === 2 && (
              <div className="space-y-5 animate-slide-in">
                <h3 className="text-base font-bold text-zinc-900 dark:text-white border-b border-zinc-150 dark:border-zinc-800 pb-2">
                  {t("Step 2: Full Job Description")}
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
            )}

            {/* STEP 3: AI Specifications */}
            {step === 3 && (
              <div className="space-y-5 animate-slide-in">
                <h3 className="text-base font-bold text-zinc-900 dark:text-white border-b border-zinc-150 dark:border-zinc-800 pb-2">
                  {t("Step 3: AI Interviewer Specifications")}
                </h3>

                {/* System Prompt */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                    {t("Specifications (System Prompt) *")}
                  </label>
                  <textarea
                    placeholder={t("Ej. Evalúa si tiene trato amable con el cliente, pregúntale sobre su experiencia manejando conmutadores, o haz una simulación sobre cómo reaccionaría ante una entrega de mercancía retrasada...")}
                    value={systemPrompt}
                    onChange={(e) => setSystemPrompt(e.target.value)}
                    required
                    rows={8}
                    className="admin-form-input text-sm font-mono"
                  />
                  <p className="text-[10px] text-zinc-450 dark:text-zinc-500 mt-1 leading-relaxed">
                    {t("Estas instrucciones configuran el criterio de evaluación de la IA. Son privadas y los candidatos no pueden verlas.")}
                  </p>
                </div>
              </div>
            )}

            {/* STEP 4: Configurations */}
            {step === 4 && (
              <div className="space-y-5 animate-slide-in">
                <h3 className="text-base font-bold text-zinc-900 dark:text-white border-b border-zinc-150 dark:border-zinc-800 pb-2">
                  {t("Step 4: Vacancy Configuration")}
                </h3>

                {/* Max Messages */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                    {t("Max Questions Limit (Optional)")}
                  </label>
                  <input
                    type="number"
                    placeholder={t("e.g. 10 (maximum questions asked by the AI)")}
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
            )}

            {/* Navigation controls */}
            <div className="flex justify-between items-center pt-6 border-t border-zinc-200 dark:border-zinc-800/80">
              {step === 1 ? (
                <button
                  key="btn-cancel"
                  type="button"
                  onClick={() => router.push("/interviewer/profiles")}
                  className="admin-btn-secondary"
                >
                  {t("Cancel")}
                </button>
              ) : (
                <button
                  key="btn-back"
                  type="button"
                  onClick={handleBack}
                  className="admin-btn-secondary"
                >
                  {t("Back")}
                </button>
              )}

              <div className="flex items-center gap-2">
                {step < stepsCount ? (
                  <button
                    key="btn-continue"
                    type="button"
                    onClick={handleNext}
                    className="admin-btn-primary"
                  >
                    {t("Continue")} →
                  </button>
                ) : (
                  <button
                    key="btn-save-finish"
                    type="submit"
                    disabled={loading || !title.trim() || !systemPrompt.trim()}
                    className="admin-btn-primary min-w-[120px]"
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
                      t("Save & Finish ✓")
                    )}
                  </button>
                )}
              </div>
            </div>
            </fieldset>
          </form>
        </div>

        {/* Right Side: Suggestions / Helper Panel */}
        {helper && (
          <div className="lg:col-span-4 bg-emerald-50/50 dark:bg-emerald-955/5 border border-emerald-100/50 dark:border-emerald-900/10 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">{helper.emoji}</span>
              <div>
                <h4 className="font-bold text-sm text-zinc-900 dark:text-emerald-455">
                  {helper.title}
                </h4>
                <p className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 dark:text-emerald-500">
                  {helper.subtitle}
                </p>
              </div>
            </div>

            <div className="space-y-4 pt-2 border-t border-emerald-100/40 dark:border-emerald-900/10">
              {helper.suggestions.map((sug, idx) => (
                <div key={idx} className="space-y-1 text-xs">
                  <strong className="text-zinc-800 dark:text-zinc-200 block font-semibold">
                    {sug.field}
                  </strong>
                  <p className="text-zinc-500 dark:text-zinc-400 leading-relaxed text-[11px]">
                    {sug.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

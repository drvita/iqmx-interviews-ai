"use client";

import React, { useState, useEffect } from "react";
import { createJobProfileAction } from "../actions";
import AdminDialog from "../../components/AdminDialog";
import PartnerSelect from "../../components/PartnerSelect";
import { useTranslation } from "@/context/LanguageContext";

interface CreateProfileDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  hidePartnerSelect?: boolean;
}

export default function CreateProfileDialog({
  isOpen,
  onClose,
  onSuccess,
  hidePartnerSelect = false,
}: CreateProfileDialogProps) {
  const { t } = useTranslation();
  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [maxMessages, setMaxMessages] = useState<number | "">("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  
  // Partner selection state
  const [partnerId, setPartnerId] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset state on open
  useEffect(() => {
    if (isOpen) {
      setTitle("");
      setDescription("");
      setShortDescription("");
      setMaxMessages("");
      setSystemPrompt("");
      setStartDate("");
      setEndDate("");
      setPartnerId("");
      setError(null);
    }
  }, [isOpen]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
      e.preventDefault();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError(t("Title is required."));
      return;
    }
    if (!hidePartnerSelect && !partnerId) {
      setError(t("Partner is required."));
      return;
    }
    if (!systemPrompt.trim()) {
      setError(t("Specifications are required."));
      return;
    }

    // Date Validations
    if (startDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const start = new Date(startDate + "T00:00:00");
      if (start < today) {
        setError(t("La fecha de inicio no puede estar en el pasado."));
        return;
      }
    }

    if (endDate) {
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
    setError(null);

    try {
      await createJobProfileAction({
        title: title.trim(),
        description: description.trim() || null,
        short_description: shortDescription.trim() || null,
        max_messages: maxMessages !== "" ? Number(maxMessages) : null,
        system_prompt: systemPrompt.trim(),
        partner_id: hidePartnerSelect ? undefined : Number(partnerId),
        start_at: startDate ? new Date(startDate + "T00:00:00").toISOString() : null,
        end_at: endDate ? new Date(endDate + "T23:59:59").toISOString() : null,
      });

      onSuccess();
      onClose();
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
    <AdminDialog
      isOpen={isOpen}
      onClose={onClose}
      title={t("Create New Job Profile")}
      icon="💼"
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold border border-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/50">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="space-y-4">
        <fieldset disabled={loading} className="space-y-4 border-0 p-0 m-0">
        {/* Row 1: Title & Partner */}
        <div className={hidePartnerSelect ? "grid grid-cols-1 gap-4" : "grid grid-cols-1 md:grid-cols-2 gap-4"}>
          {/* Title */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
              {t("Title *")}
            </label>
            <input
              type="text"
              placeholder={t("e.g. Senior Backend Engineer (Python)")}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="admin-form-input"
            />
          </div>

          {/* Partner Combobox */}
          {!hidePartnerSelect && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                {t("Partner *")}
              </label>
              <PartnerSelect
                value={partnerId}
                onChange={setPartnerId}
              />
            </div>
          )}
        </div>

        {/* Row 2: Short Description & Max Messages */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Short Description */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
              {t("Short Description (Optional)")}
            </label>
            <input
              type="text"
              placeholder={t("e.g. Brief flat intro text for dashboard overview")}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              className="admin-form-input"
            />
          </div>

          {/* Max Messages */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
              {t("Max Questions Limit (Optional)")}
            </label>
            <input
              type="number"
              placeholder={t("e.g. 10 (maximum questions asked)")}
              value={maxMessages}
              onChange={(e) => setMaxMessages(e.target.value === "" ? "" : Number(e.target.value))}
              min={1}
              className="admin-form-input"
            />
          </div>
        </div>

        {/* Row 3: Start Date & End Date */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Start Date */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
              {t("Start Date (Optional)")}
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="admin-form-input"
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
              className="admin-form-input"
            />
          </div>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
            {t("Description (Optional)")}
          </label>
          <textarea
            placeholder={t("Summarize the core expectations or requirements of the vacancy...")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            className="admin-form-input resize-none"
          />
        </div>

        {/* System Prompt instructions */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
            {t("Specifications *")}
          </label>
          <textarea
            placeholder={t("Specify the guidelines and instructions for the interview...")}
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            required
            rows={5}
            className="admin-form-input font-mono"
          />
          <p className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-1 leading-relaxed">
            {t("These specifications dictate the behavior and questions of the AI interviewer.")}
          </p>
        </div>

        {/* Actions bar */}
        <div className="admin-dialog-footer">
          <button
            onClick={onClose}
            type="button"
            className="admin-btn-secondary"
          >
            {t("Cancel")}
          </button>
          <button
            type="submit"
            disabled={loading || (!hidePartnerSelect && !partnerId) || !title.trim() || !systemPrompt.trim()}
            className="admin-btn-primary"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>{t("Creating...")}</span>
              </>
            ) : (
              t("Create Template")
            )}
          </button>
        </div>
        </fieldset>
      </form>
    </AdminDialog>
  );
}

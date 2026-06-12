"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { listPartnersAction, PartnerResponse } from "../partners/actions";
import { useTranslation } from "@/context/LanguageContext";

interface PartnerSelectProps {
  value: string; // The selected partner ID (as string)
  onChange: (value: string) => void;
  required?: boolean;
}

export default function PartnerSelect({
  value,
  onChange,
  required = false,
}: PartnerSelectProps) {
  const { t } = useTranslation();
  const [partners, setPartners] = useState<PartnerResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [partnerSearch, setPartnerSearch] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Load partners on mount
  useEffect(() => {
    let active = true;
    async function fetchPartners() {
      setLoading(true);
      try {
        const data = await listPartnersAction({ limit: 200 });
        if (active) {
          setPartners(data);
        }
      } catch (err) {
        console.error("Failed to load partners:", err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    fetchPartners();
    return () => {
      active = false;
    };
  }, []);

  // Handle click outside dropdown to close it
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Filter active partners based on search text (including the selected partner even if inactive)
  const filteredPartners = useMemo(() => {
    return partners.filter(
      (p) =>
        (p.is_active || p.id.toString() === value) &&
        p.name.toLowerCase().includes(partnerSearch.toLowerCase())
    );
  }, [partners, partnerSearch, value]);

  // Selected partner object
  const selectedPartnerObj = useMemo(() => {
    return partners.find((p) => p.id.toString() === value) || null;
  }, [partners, value]);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className="admin-form-input flex items-center justify-between text-left cursor-pointer focus:ring-1 focus:ring-violet-500 w-full"
      >
        <span className={selectedPartnerObj ? "text-zinc-900 dark:text-white font-medium" : "text-zinc-400 dark:text-zinc-500"}>
          {loading && partners.length === 0
            ? t("Loading partners...")
            : selectedPartnerObj
            ? selectedPartnerObj.name
            : t("Select partner...")}
        </span>
        <span className="text-zinc-400 dark:text-zinc-600 text-xs">▼</span>
      </button>

      {isDropdownOpen && (
        <div className="absolute z-50 mt-1.5 w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl p-2 space-y-2">
          <input
            type="text"
            placeholder={t("🔍 Search partner...")}
            value={partnerSearch}
            onChange={(e) => setPartnerSearch(e.target.value)}
            className="admin-form-input text-xs !h-9"
            autoFocus
          />
          <div className="max-h-[150px] overflow-y-auto space-y-1 pr-1 custom-scrollbar">
            {filteredPartners.length === 0 ? (
              <div className="text-xs text-zinc-500 p-3 text-center">
                {loading ? t("Loading...") : t("No active partners found")}
              </div>
            ) : (
              filteredPartners.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onChange(p.id.toString());
                    setIsDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors flex flex-col ${
                    value === p.id.toString()
                      ? "bg-violet-600 text-white font-semibold"
                      : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
                  }`}
                >
                  <span>{p.name}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

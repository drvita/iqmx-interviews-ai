"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  ProfileResponse, 
  CandidateCVResponse, 
  UserRequirement,
  updateUserProfileAction,
  uploadUserCvAction,
  downloadCvAction 
} from "@/app/auth/actions";

interface WizardContainerProps {
  initialProfile: ProfileResponse | null;
  initialCvs: CandidateCVResponse[];
  initialRequirements: UserRequirement[];
}

export default function WizardContainer({
  initialProfile,
  initialCvs,
  initialRequirements,
}: WizardContainerProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Step 1: Profile form state
  const [birthDate, setBirthDate] = useState(
    initialProfile?.birth_date || ""
  );
  const [preferredLanguage, setPreferredLanguage] = useState(
    initialProfile?.preferred_language || "es"
  );
  const [gender, setGender] = useState(
    initialProfile?.gender || ""
  );

  // Step 2: CV list and upload state
  const [cvsList, setCvsList] = useState<CandidateCVResponse[]>(initialCvs);
  const [file, setFile] = useState<File | null>(null);
  const [cvTitle, setCvTitle] = useState("");
  const [downloadingCvId, setDownloadingCvId] = useState<number | null>(null);

  const handleViewCv = async (cvId: number, filePath: string) => {
    setDownloadingCvId(cvId);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const base64 = await downloadCvAction(filePath);
      const binaryString = window.atob(base64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");
    } catch (err) {
      console.error("Error downloading CV:", err);
      setErrorMsg("Failed to download CV file.");
    } finally {
      setDownloadingCvId(null);
    }
  };

  // Check if profile is complete
  const isProfileComplete = 
    birthDate !== "" && 
    (preferredLanguage === "es" || preferredLanguage === "en") &&
    (gender === "male" || gender === "female" || gender === "other" || gender === "prefer_not_to_say");

  // Check if CV is present
  const isCvComplete = cvsList.length > 0;

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    // Client-side validations
    if (!birthDate) {
      setErrorMsg("Please select your birth date.");
      return;
    }

    const selectedDate = new Date(birthDate);
    const today = new Date();
    if (selectedDate > today) {
      setErrorMsg("Birth date cannot be in the future.");
      return;
    }

    if (preferredLanguage !== "es" && preferredLanguage !== "en") {
      setErrorMsg("Preferred language must be either Spanish or English.");
      return;
    }

    if (!gender) {
      setErrorMsg("Please select your gender.");
      return;
    }

    setLoading(true);
    try {
      const res = await updateUserProfileAction({
        birth_date: birthDate,
        preferred_language: preferredLanguage,
        gender: gender,
      });

      if (res.success) {
        setSuccessMsg("Profile updated successfully!");
        setTimeout(() => {
          setSuccessMsg(null);
          setStep(2);
        }, 1000);
      } else {
        setErrorMsg(res.error || "Failed to update profile.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleCvSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!cvTitle.trim()) {
      setErrorMsg("Please provide a title for your CV.");
      return;
    }

    if (!file) {
      setErrorMsg("Please select a PDF file to upload.");
      return;
    }

    if (file.type !== "application/pdf") {
      setErrorMsg("Only PDF files are allowed.");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", cvTitle.trim());

      const res = await uploadUserCvAction(formData);

      if (res.success) {
        setSuccessMsg("CV uploaded successfully!");
        setFile(null);
        setCvTitle("");
        
        // Refresh CVs list
        const updatedCvsList = [
          ...cvsList,
          {
            id: Date.now(), // Mock temporary ID
            candidate_id: 0,
            title: cvTitle.trim(),
            summary: "Uploaded recently",
            file_path: `/media/cvs/temp-${file.name}`,
            created_at: new Date().toISOString(),
          }
        ];
        setCvsList(updatedCvsList);
        
        setTimeout(() => {
          setSuccessMsg(null);
        }, 2000);
      } else {
        setErrorMsg(res.error || "Failed to upload CV.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = () => {
    router.push("/candidate");
    router.refresh();
  };

  return (
    <div className="space-y-8">
      {/* Wizard Header */}
      <div className="space-y-2 text-center">
        <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white">
          Complete Your Profile Setup
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
          Please fill out your basic profile details and upload your resume to begin applying for AI interviews.
        </p>
      </div>

      {/* Steps Progress Indicator */}
      <div className="flex items-center justify-center max-w-md mx-auto relative px-4">
        {/* Connection Line */}
        <div className="absolute left-[20%] right-[20%] top-1/2 -translate-y-1/2 h-[2px] bg-slate-200 dark:bg-slate-800 -z-10">
          <div 
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: step > 1 || isProfileComplete ? "100%" : "0%" }}
          />
        </div>

        {/* Step 1 Indicator */}
        <button
          onClick={() => setStep(1)}
          className="flex flex-col items-center gap-1.5 focus:outline-none cursor-pointer group"
        >
          <div
            className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
              step === 1
                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/20"
                : isProfileComplete
                ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                : "bg-slate-100 dark:bg-slate-850 text-slate-400 border border-slate-200 dark:border-slate-800"
            }`}
          >
            {isProfileComplete ? "✓" : "1"}
          </div>
          <span
            className={`text-[10px] font-bold uppercase tracking-wider transition-colors duration-300 ${
              step === 1 ? "text-emerald-600 dark:text-emerald-500" : "text-slate-400"
            }`}
          >
            Profile
          </span>
        </button>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Step 2 Indicator */}
        <button
          onClick={() => {
            if (isProfileComplete) setStep(2);
          }}
          disabled={!isProfileComplete}
          className="flex flex-col items-center gap-1.5 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer group"
        >
          <div
            className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
              step === 2
                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/20"
                : isCvComplete
                ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                : "bg-slate-100 dark:bg-slate-850 text-slate-400 border border-slate-200 dark:border-slate-800"
            }`}
          >
            {isCvComplete ? "✓" : "2"}
          </div>
          <span
            className={`text-[10px] font-bold uppercase tracking-wider transition-colors duration-300 ${
              step === 2 ? "text-emerald-600 dark:text-emerald-500" : "text-slate-400"
            }`}
          >
            Resume (CV)
          </span>
        </button>
      </div>

      {/* Main Wizard Form Card */}
      <div className="candidate-panel bg-white/80 dark:bg-slate-900/60 backdrop-blur-md shadow-xl border border-slate-200/80 dark:border-slate-800/80 p-8 rounded-3xl">
        
        {/* Messages */}
        {errorMsg && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-455 text-xs font-medium leading-relaxed">
            ⚠️ {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-medium leading-relaxed">
            ✓ {successMsg}
          </div>
        )}

        {/* STEP 1: Profile Details Form */}
        {step === 1 && (
          <form onSubmit={handleProfileSubmit} className="space-y-6">
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-950 dark:text-white">
                Step 1: Profile Details
              </h3>
              <p className="text-xs text-slate-455 dark:text-slate-500">
                Provide your date of birth and preferred language for interview delivery.
              </p>
            </div>

            {/* Birth Date Input */}
            <div className="space-y-2">
              <label 
                htmlFor="birthDate" 
                className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block"
              >
                Birth Date
              </label>
              <input
                id="birthDate"
                type="date"
                required
                value={birthDate}
                max={new Date().toISOString().split("T")[0]}
                onChange={(e) => setBirthDate(e.target.value)}
                className="form-input text-sm h-12 rounded-xl"
              />
            </div>

            {/* Preferred Language Buttons */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Preferred Language
              </label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setPreferredLanguage("es")}
                  className={`flex flex-col items-center gap-2.5 p-4 rounded-xl border text-center transition-all cursor-pointer ${
                    preferredLanguage === "es"
                      ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-455"
                      : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850/50"
                  }`}
                >
                  <span className="text-2xl">🇪🇸</span>
                  <div className="space-y-0.5">
                    <p className="font-bold text-sm text-slate-800 dark:text-slate-200">Español</p>
                    <p className="text-[10px] text-slate-455">Spanish</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setPreferredLanguage("en")}
                  className={`flex flex-col items-center gap-2.5 p-4 rounded-xl border text-center transition-all cursor-pointer ${
                    preferredLanguage === "en"
                      ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-455"
                      : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850/50"
                  }`}
                >
                  <span className="text-2xl">🇬🇧</span>
                  <div className="space-y-0.5">
                    <p className="font-bold text-sm text-slate-800 dark:text-slate-200">English</p>
                    <p className="text-[10px] text-slate-455">Inglés</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Gender Selector */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Gender
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { value: "male", label: "Male", labelEs: "Masculino", emoji: "👨" },
                  { value: "female", label: "Female", labelEs: "Femenino", emoji: "👩" },
                  { value: "other", label: "Other", labelEs: "Otro", emoji: "🧑" },
                  { value: "prefer_not_to_say", label: "Decline", labelEs: "Prefiero no decirlo", emoji: "🤐" },
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setGender(item.value)}
                    className={`flex flex-col items-center justify-center p-3.5 rounded-xl border text-center transition-all cursor-pointer ${
                      gender === item.value
                        ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-455"
                        : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850/50"
                    }`}
                  >
                    <span className="text-xl mb-1">{item.emoji}</span>
                    <p className="font-bold text-xs text-slate-800 dark:text-slate-200 leading-tight">{item.label}</p>
                    <p className="text-[9px] text-slate-455 leading-none mt-0.5">{item.labelEs}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800/60">
              <button
                type="submit"
                disabled={loading}
                className="candidate-btn-primary min-w-[140px]"
              >
                {loading ? "Saving..." : "Save & Continue →"}
              </button>
            </div>
          </form>
        )}

        {/* STEP 2: CV Upload Form */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-950 dark:text-white">
                Step 2: Resume (CV) Document
              </h3>
              <p className="text-xs text-slate-455 dark:text-slate-500">
                Upload your resume in PDF format so Gemini AI can tailor the interview experience to your background.
              </p>
            </div>

            {/* Existing CVs list */}
            {cvsList.length > 0 && (
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  Uploaded Documents
                </label>
                <div className="space-y-2">
                  {cvsList.map((cv, idx) => (
                    <div 
                      key={cv.id || idx} 
                      className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xl shrink-0">📄</span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-350 truncate">
                            {cv.title || cv.file_path.split("/").pop()}
                          </p>
                          <p className="text-[9px] text-slate-400">
                            Status: Ready for review
                          </p>
                        </div>
                      </div>
                      {/* Check if temp or has real link */}
                      {!cv.file_path.includes("temp-") ? (
                        <button
                          type="button"
                          onClick={() => handleViewCv(cv.id, cv.file_path)}
                          disabled={downloadingCvId === cv.id}
                          className="text-xs text-emerald-600 dark:text-emerald-455 hover:underline font-bold bg-transparent border-none p-0 cursor-pointer disabled:opacity-50"
                        >
                          {downloadingCvId === cv.id ? "Loading..." : "View →"}
                        </button>
                      ) : (
                        <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-455">
                          Uploaded
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Upload form */}
            <form onSubmit={handleCvSubmit} className="space-y-4">
              {/* CV Title Input */}
              <div className="space-y-2">
                <label 
                  htmlFor="cvTitle" 
                  className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block"
                >
                  CV Title / Título del CV (Required)
                </label>
                <input
                  id="cvTitle"
                  type="text"
                  required
                  placeholder="e.g. CV Desarrollador Python Backend"
                  value={cvTitle}
                  onChange={(e) => setCvTitle(e.target.value)}
                  disabled={loading}
                  className="form-input text-sm h-11 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <label 
                  htmlFor="cvFile" 
                  className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block"
                >
                  Upload New Resume (PDF Only)
                </label>
                
                {/* Drag and Drop Zone simulation */}
                <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-2xl p-6 transition-all text-center relative bg-slate-50/20 dark:bg-slate-900/20">
                  <input
                    id="cvFile"
                    type="file"
                    accept=".pdf,application/pdf"
                    required
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        setFile(e.target.files[0]);
                      }
                    }}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="space-y-2">
                    <div className="text-3xl">📤</div>
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-350">
                      {file ? file.name : "Click or drag PDF file here to upload"}
                    </div>
                    <p className="text-[10px] text-slate-400">
                      PDF up to 10MB
                    </p>
                  </div>
                </div>
              </div>

              {file && (
                <button
                  type="submit"
                  disabled={loading}
                  className="candidate-btn-primary w-full h-11 text-xs"
                >
                  {loading ? "Uploading..." : "Upload Document"}
                </button>
              )}
            </form>

            {/* Navigation & Completion Actions */}
            <div className="flex justify-between pt-6 border-t border-slate-100 dark:border-slate-800/60">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="candidate-btn-secondary h-11"
              >
                ← Back to Profile
              </button>
              
              <button
                type="button"
                disabled={!isCvComplete}
                onClick={handleFinish}
                className="candidate-btn-primary min-w-[140px] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Finish & Go to Portal ✓
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

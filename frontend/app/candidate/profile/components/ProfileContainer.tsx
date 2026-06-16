"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  UserMeResponse,
  ProfileResponse, 
  CandidateCVResponse, 
  updateUserProfileAction,
  uploadUserCvAction,
  deleteUserCvAction,
  changePasswordAction,
  downloadCvAction
} from "@/app/auth/actions";
import { useTranslation } from "@/context/LanguageContext";
import LinkedIdentitiesCard from "@/app/admin/profile/components/LinkedIdentitiesCard";

interface ProfileContainerProps {
  currentUser: UserMeResponse;
  initialProfile: ProfileResponse | null;
  initialCvs: CandidateCVResponse[];
  onDeleteIdentity?: (id: number) => Promise<{ success: boolean; error?: string }>;
}

export default function ProfileContainer({
  currentUser,
  initialProfile,
  initialCvs,
  onDeleteIdentity,
}: ProfileContainerProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"profile" | "cv" | "security" | "integrations">("profile");
  const { t, setLang } = useTranslation();
  
  // Loading & Message States
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Tab 1: Profile Details state
  const [fullName, setFullName] = useState(currentUser.full_name || "");
  const [birthDate, setBirthDate] = useState(initialProfile?.birth_date || "");
  const [preferredLanguage, setPreferredLanguage] = useState(initialProfile?.preferred_language || "es");
  const [gender, setGender] = useState(initialProfile?.gender || "");

  // Sync state if currentUser changes from server refresh
  React.useEffect(() => {
    if (currentUser.full_name) {
      setFullName(currentUser.full_name);
    }
  }, [currentUser.full_name]);

  // Tab 2: CV management state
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
      setErrorMsg(t("Failed to download CV file."));
    } finally {
      setDownloadingCvId(null);
    }
  };

  // Tab 3: Security / Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!fullName.trim()) {
      setErrorMsg(t("Please enter your full name."));
      return;
    }

    if (!birthDate) {
      setErrorMsg(t("Please select your birth date."));
      return;
    }

    const selectedDate = new Date(birthDate);
    if (selectedDate > new Date()) {
      setErrorMsg(t("Birth date cannot be in the future."));
      return;
    }

    if (!gender) {
      setErrorMsg(t("Please select your gender."));
      return;
    }

    setLoading(true);
    try {
      const res = await updateUserProfileAction({
        full_name: fullName.trim(),
        birth_date: birthDate,
        preferred_language: preferredLanguage,
        gender: gender,
      });

      if (res.success) {
        setSuccessMsg(t("Personal details updated successfully."));
        // Sync layout, cookie, context state, and refresh DB
        await setLang(preferredLanguage);
        router.refresh();
      } else {
        setErrorMsg(t(res.error || "Failed to update profile."));
      }
    } catch (err: any) {
      setErrorMsg(t(err.message || "An unexpected error occurred."));
    } finally {
      setLoading(false);
    }
  };

  const handleCvUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!cvTitle.trim()) {
      setErrorMsg(t("Please provide a title for your CV."));
      return;
    }

    if (cvsList.length >= 2) {
      setErrorMsg(t("You can upload a maximum of 2 CVs. Please delete an existing document first."));
      return;
    }

    if (!file) {
      setErrorMsg(t("Please select a PDF file."));
      return;
    }

    if (file.type !== "application/pdf") {
      setErrorMsg(t("Only PDF files are allowed."));
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", cvTitle.trim());

      const res = await uploadUserCvAction(formData);

      if (res.success) {
        setSuccessMsg(t("CV document uploaded successfully."));
        setFile(null);
        setCvTitle("");
        
        // Refresh local list
        const updatedCvsList = [
          ...cvsList,
          {
            id: Date.now(), // Temp unique key
            candidate_id: currentUser.id,
            title: cvTitle.trim(),
            summary: "Uploaded recently",
            file_path: `/media/cvs/temp-${file.name}`,
            created_at: new Date().toISOString(),
          }
        ];
        setCvsList(updatedCvsList);
        router.refresh();
      } else {
        setErrorMsg(t(res.error || "Failed to upload CV."));
      }
    } catch (err: any) {
      setErrorMsg(t(err.message || "An unexpected error occurred."));
    } finally {
      setLoading(false);
    }
  };

  const handleCvDelete = async (cvId: number, fileName: string) => {
    const promptMessage = t("Are you sure you want to delete {fileName}?").replace("{fileName}", fileName.split("/").pop() || "");
    if (!confirm(promptMessage)) {
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);
    
    try {
      const res = await deleteUserCvAction(cvId);
      if (res.success) {
        setSuccessMsg(t("CV document deleted successfully."));
        setCvsList(cvsList.filter((cv) => cv.id !== cvId));
        router.refresh();
      } else {
        setErrorMsg(t(res.error || "Failed to delete CV."));
      }
    } catch (err: any) {
      setErrorMsg(t(err.message || "An unexpected error occurred."));
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setErrorMsg(t("All password fields are required."));
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg(t("New password must be at least 6 characters long."));
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg(t("New passwords do not match."));
      return;
    }

    setLoading(true);
    try {
      const res = await changePasswordAction({
        current_password: currentPassword,
        new_password: newPassword,
      });

      if (res.success) {
        setSuccessMsg(t("Password changed successfully."));
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setErrorMsg(t(res.error || "Failed to change password. Make sure current password is correct."));
      }
    } catch (err: any) {
      setErrorMsg(t(err.message || "An unexpected error occurred."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Back to candidate dashboard link */}
      <div>
        <Link
          href="/candidate"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-500 transition-colors group cursor-pointer"
        >
          <span className="group-hover:-translate-x-0.5 transition-transform">
            ←
          </span>
          {t("Back to Portal / Volver al Portal")}
        </Link>
      </div>

      {/* Page Title & Profile Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800/60">
        <div className="space-y-1">
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white">
            {t("My Profile Settings")}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t("Manage your personal data, credentials, and curriculum documents.")}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/50 dark:border-slate-800/80 text-xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-sm">
            {currentUser.full_name.charAt(0)}
          </div>
          <div>
            <p className="font-bold text-slate-850 dark:text-slate-100">{currentUser.full_name}</p>
            <p className="text-[10px] text-slate-455 font-mono">{currentUser.email}</p>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-px">
        {[
          { key: "profile", label: t("Personal Details"), icon: "👤" },
          { key: "cv", label: t("Curriculum Vitae"), icon: "📄" },
          { key: "security", label: t("Security & Auth"), icon: "🔑" },
          ...(onDeleteIdentity ? [{ key: "integrations", label: t("Integrations"), icon: "🔗" }] : []),
        ].map((tab) => (

          <button
            key={tab.key}
            onClick={() => {
              setActiveTab(tab.key as any);
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`px-4 py-3 text-xs font-bold transition-all border-b-2 -mb-px cursor-pointer ${
              activeTab === tab.key
                ? "border-emerald-600 dark:border-emerald-500 text-emerald-600 dark:text-emerald-400"
                : "border-transparent text-slate-455 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Main Container Card */}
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

        {/* TAB 1: Profile Details */}
        {activeTab === "profile" && (
          <form onSubmit={handleProfileSubmit} className="space-y-6">
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-950 dark:text-white">
                {t("Personal Information")}
              </h3>
              <p className="text-xs text-slate-455 dark:text-slate-500">
                {t("Update your name, birthday, language, and gender preferences.")}
              </p>
            </div>

            {/* Full Name Input */}
            <div className="space-y-2">
              <label 
                htmlFor="fullName" 
                className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block"
              >
                {t("Full Name")}
              </label>
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="form-input text-sm h-12 rounded-xl"
                placeholder={t("Enter your full name")}
              />
            </div>

            {/* Birth Date Input */}
            <div className="space-y-2">
              <label 
                htmlFor="birthDate" 
                className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block"
              >
                {t("Birth Date")}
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
                {t("Preferred Language")}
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
                {t("Gender")}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { value: "male", label: t("Male"), labelEs: "Masculino", emoji: "👨" },
                  { value: "female", label: t("Female"), labelEs: "Femenino", emoji: "👩" },
                  { value: "other", label: t("Other"), labelEs: "Otro", emoji: "🧑" },
                  { value: "prefer_not_to_say", label: t("Decline"), labelEs: "Prefiero no decirlo", emoji: "🤐" },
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

            {/* Submit Action */}
            <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800/60">
              <button
                type="submit"
                disabled={loading}
                className="candidate-btn-primary min-w-[140px]"
              >
                {loading ? t("Saving...") : t("Save Details")}
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: CV Management */}
        {activeTab === "cv" && (
          <div className="space-y-6">
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold text-slate-950 dark:text-white">
                  {t("Uploaded Resumes")}
                </h3>
                <span className="candidate-badge-neutral text-[10px] font-bold">
                  {t("{count} / 2 uploaded").replace("{count}", cvsList.length.toString())}
                </span>
              </div>
              <p className="text-xs text-slate-455 dark:text-slate-500">
                {t("You can upload up to 2 distinct PDF resumes. Gemini AI uses these to adapt the interview questions.")}
              </p>
            </div>

            {/* List CVs */}
            {cvsList.length === 0 ? (
              <div className="text-center py-10 border border-dashed border-slate-250 dark:border-slate-800 rounded-2xl space-y-2 bg-slate-50/20 dark:bg-slate-900/10">
                <p className="text-2xl">📂</p>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">{t("No CV documents found")}</p>
                <p className="text-[10px] text-slate-400">{t("Upload your first resume below")}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {cvsList.map((cv, index) => (
                  <div 
                    key={cv.id || index}
                    className="flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-2xl shrink-0">📄</span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-md">
                          {cv.title || cv.file_path.split("/").pop()}
                        </p>
                        <p className="text-[10px] text-slate-455">
                          {cv.file_path.split("/").pop()} • {cv.created_at ? `${t("Uploaded on")} ${new Date(cv.created_at).toLocaleDateString()}` : t("Ready")}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      {!cv.file_path.includes("temp-") ? (
                        <button
                          type="button"
                          onClick={() => handleViewCv(cv.id, cv.file_path)}
                          disabled={downloadingCvId === cv.id}
                          className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-bold bg-transparent border-none p-0 cursor-pointer disabled:opacity-50"
                        >
                          {downloadingCvId === cv.id ? t("Loading...") : t("View")}
                        </button>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-500">{t("Ready")}</span>
                      )}
                      
                      {/* Delete action */}
                      {!cv.file_path.includes("temp-") && (
                        <button
                          onClick={() => handleCvDelete(cv.id, cv.file_path)}
                          disabled={loading}
                          className="text-xs text-rose-600 hover:underline font-bold cursor-pointer disabled:opacity-50"
                        >
                          {t("Delete")}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Upload CV Form (only if less than 2) */}
            {cvsList.length < 2 ? (
              <form onSubmit={handleCvUpload} className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800/60">
                {/* CV Title Input */}
                <div className="space-y-2">
                  <label 
                    htmlFor="cvTitle" 
                    className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block"
                  >
                    {t("CV Title (Required)")}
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
                    htmlFor="fileInput" 
                    className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block"
                  >
                    {t("Upload New CV (PDF only)")}
                  </label>
                  <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-2xl p-6 transition-all text-center relative bg-slate-50/20 dark:bg-slate-900/20">
                    <input
                      id="fileInput"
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
                        {file ? file.name : t("Click or drag PDF resume here to upload")}
                      </div>
                      <p className="text-[10px] text-slate-400">
                        {t("PDF up to 10MB")}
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
                    {loading ? t("Uploading...") : t("Upload Document")}
                  </button>
                )}
              </form>
            ) : (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs">
                💡 {t("You have reached the maximum number of CV documents (2). Delete one of your existing resumes to upload a new one.")}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Security & Password */}
        {activeTab === "security" && (
          <form onSubmit={handlePasswordSubmit} className="space-y-6">
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-950 dark:text-white">
                {t("Change Password")}
              </h3>
              <p className="text-xs text-slate-455 dark:text-slate-500">
                {t("Ensure your account is protected by setting a strong, unique credential.")}
              </p>
            </div>

            {/* Current Password */}
            <div className="space-y-2">
              <label 
                htmlFor="currentPassword" 
                className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block"
              >
                {t("Current Password")}
              </label>
              <input
                id="currentPassword"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="form-input text-sm h-12 rounded-xl"
                placeholder="••••••••"
              />
            </div>

            {/* New Password */}
            <div className="space-y-2">
              <label 
                htmlFor="newPassword" 
                className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block"
              >
                {t("New Password")}
              </label>
              <input
                id="newPassword"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="form-input text-sm h-12 rounded-xl"
                placeholder={t("Min. 6 characters")}
              />
            </div>

            {/* Confirm New Password */}
            <div className="space-y-2">
              <label 
                htmlFor="confirmPassword" 
                className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block"
              >
                {t("Confirm New Password")}
              </label>
              <input
                id="confirmPassword"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="form-input text-sm h-12 rounded-xl"
                placeholder={t("Confirm your new password")}
              />
            </div>

            {/* Submit Password Action */}
            <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800/60">
              <button
                type="submit"
                disabled={loading}
                className="candidate-btn-primary min-w-[140px]"
              >
                {loading ? t("Updating...") : t("Change Password")}
              </button>
            </div>
          </form>
        )}

        {/* TAB 4: Integrations */}
        {activeTab === "integrations" && onDeleteIdentity && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-950 dark:text-white">
                {t("Linked Accounts")}
              </h3>
              <p className="text-xs text-slate-455 dark:text-slate-500">
                {t("Manage your external platform integrations. Removing a linked account will also clear your conversation history with the bot.")}
              </p>
            </div>
            <LinkedIdentitiesCard
              initialIdentities={currentUser.identities ?? []}
              onDelete={onDeleteIdentity}
            />
          </div>
        )}
      </div>
    </div>
  );
}

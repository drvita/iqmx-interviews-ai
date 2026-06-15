"use server";

import { cookies } from "next/headers";
import { request } from "@/lib/request";
import { decodeJwt } from "@/lib/auth";

interface LoginResponse {
  access_token: string;
  token_type: string;
}

export interface LoginState {
  success: boolean;
  error: string | null;
  redirectPath?: string;
  email?: string;
}

export interface RegisterState {
  success: boolean;
  error: string | null;
  email?: string;
  fullName?: string;
  role?: string;
  companyName?: string;
}

export interface UserIdentityResponse {
  id: number;
  provider: string;
  provider_user_id: string;
  created_at: string;
}

export interface UserMeResponse {
  id: number;
  role_id: number;
  full_name: string;
  email: string;
  is_active: boolean;
  role?: {
    id: number;
    name: string;
    description: string | null;
  };
  profile?: ProfileResponse;
  identities?: UserIdentityResponse[];
}

export async function loginAction(prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const redirect = formData.get("redirect") as string | null;

  if (!email || !password) {
    return {
      success: false,
      error: "Email and password are required.",
      email,
    };
  }

  try {
    const res = await request<LoginResponse>("auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    if (res && res.access_token) {
      const payload = decodeJwt(res.access_token);
      const exp = payload?.exp;
      const maxAge = exp ? Math.max(0, exp - Math.floor(Date.now() / 1000)) : 60 * 60 * 24;

      const cookieStore = await cookies();
      cookieStore.set("auth_token", res.access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge,
        sameSite: "lax",
        path: "/",
      });

      // Set language cookie based on user's profile preference
      try {
        const me = await request<UserMeResponse>("auth/me", { method: "GET" });
        const lang = me?.profile?.preferred_language;
        if (lang === "en" || lang === "es") {
          cookieStore.set("lang", lang, {
            path: "/",
            maxAge: 60 * 60 * 24 * 365,
            sameSite: "lax",
          });
        }
      } catch {
        // Non-blocking: login still succeeds if language fetch fails
      }

      const role = payload?.role; // "Admin", "Interviewer", "Candidate"

      let redirectPath = "";
      if (role === "Admin") {
        redirectPath = "/admin";
        // Admins can redirect to admin paths or root
        if (redirect && !redirect.startsWith("/candidate") && !redirect.startsWith("/interviewer") && (redirect.startsWith("/admin"))) {
          redirectPath = redirect;
        }
      } else if (role === "Interviewer") {
        redirectPath = "/interviewer";
        // Interviewers can redirect to interviewer paths or root
        if (redirect && !redirect.startsWith("/candidate") && !redirect.startsWith("/admin") && (redirect.startsWith("/interviewer"))) {
          redirectPath = redirect;
        }
      } else {
        // Fallback to Candidate (least privilege)
        redirectPath = "/candidate";
        // Candidates can only redirect to candidate paths
        if (redirect && redirect.startsWith("/candidate")) {
          redirectPath = redirect;
        }
      }

      return {
        success: true,
        error: null,
        redirectPath,
      };
    }

    return {
      success: false,
      error: "Unexpected authentication error.",
      email,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Error signing in.",
      email,
    };
  }
}

export async function registerAction(prevState: RegisterState, formData: FormData): Promise<RegisterState> {
  const fullName = formData.get("fullName") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const role = (formData.get("role") as string) || "Candidate";
  const companyName = formData.get("companyName") as string | null;

  if (!fullName || !email || !password) {
    return {
      success: false,
      error: "All fields are required.",
      email,
      fullName,
      role,
      companyName: companyName || undefined,
    };
  }

  if (role === "Interviewer" && (!companyName || !companyName.trim())) {
    return {
      success: false,
      error: "Company name is required for interviewer",
      email,
      fullName,
      role,
      companyName: companyName || undefined,
    };
  }

  try {
    // 1. Create the user account
    const res = await request<UserMeResponse>("auth/register", {
      method: "POST",
      body: JSON.stringify({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        role,
        company_name: role === "Interviewer" ? companyName?.trim() : undefined,
      }),
    });

    if (res && res.id) {
      // 2. Automatically log the user in after successful registration
      try {
        const loginRes = await request<LoginResponse>("auth/login", {
          method: "POST",
          body: JSON.stringify({ email: email.trim(), password }),
        });

        if (loginRes && loginRes.access_token) {
          const payload = decodeJwt(loginRes.access_token);
          const exp = payload?.exp;
          const maxAge = exp ? Math.max(0, exp - Math.floor(Date.now() / 1000)) : 60 * 60 * 24;

          const cookieStore = await cookies();
          cookieStore.set("auth_token", loginRes.access_token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            maxAge,
            sameSite: "lax",
            path: "/",
          });
        }
      } catch (loginErr) {
        console.error("Auto login after registration failed:", loginErr);
      }

      return {
        success: true,
        error: null,
        email,
        fullName,
        role,
      };
    }

    return {
      success: false,
      error: "Unexpected error during registration.",
      email,
      fullName,
      role,
      companyName: companyName || undefined,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Error registering account.",
      email,
      fullName,
      role,
      companyName: companyName || undefined,
    };
  }
}

export async function getCurrentUserAction(): Promise<UserMeResponse | null> {
  try {
    return await request<UserMeResponse>("auth/me", {
      method: "GET",
      next: { revalidate: 0 },
    });
  } catch {
    return null;
  }
}

export interface UserRequirement {
  key: string;
  message: string;
  severity: "info" | "warning" | "error";
  is_blocking: boolean;
  resolution_path: string | null;
}

export async function getUserRequirementsAction(): Promise<UserRequirement[]> {
  try {
    return await request<UserRequirement[]>("user/requirements", {
      method: "GET",
      next: { revalidate: 0 },
    });
  } catch (err) {
    console.error("Failed to fetch user requirements:", err);
    return [];
  }
}

export async function inlineLoginAction(email: string, password: string): Promise<{ success: boolean; error: string | null }> {
  if (!email || !password) {
    return { success: false, error: "Email and password are required." };
  }

  try {
    const res = await request<LoginResponse>("auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    if (res && res.access_token) {
      const payload = decodeJwt(res.access_token);
      const exp = payload?.exp;
      const maxAge = exp ? Math.max(0, exp - Math.floor(Date.now() / 1000)) : 60 * 60 * 24;

      const cookieStore = await cookies();
      cookieStore.set("auth_token", res.access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge,
        sameSite: "lax",
        path: "/",
      });

      // Set language cookie based on user's profile preference
      try {
        const me = await request<UserMeResponse>("auth/me", { method: "GET" });
        const lang = me?.profile?.preferred_language;
        if (lang === "en" || lang === "es") {
          cookieStore.set("lang", lang, {
            path: "/",
            maxAge: 60 * 60 * 24 * 365,
            sameSite: "lax",
          });
        }
      } catch {
        // Non-blocking: login still succeeds if language fetch fails
      }

      return {
        success: true,
        error: null,
      };
    }

    return {
      success: false,
      error: "Incorrect email or password.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Error signing in.",
    };
  }
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete("auth_token");
  // Redirect to new unified auth login screen
  const { redirect } = await import("next/navigation");
  redirect("/auth/login");
}

export async function validateTokenAndRedirect() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;
  const payload = token ? decodeJwt(token) : null;
  const isExpired = payload?.exp ? Date.now() >= payload.exp * 1000 : false;

  const { redirect } = await import("next/navigation");
  if (!token || !payload || isExpired) {
    // Session is invalid or expired, clear cookie and redirect to login
    cookieStore.delete("auth_token");
    redirect("/auth/login");
    return;
  }

  // Session is valid, redirect to corresponding portal
  const role = payload.role;
  if (role === "Admin" || role === "Interviewer") {
    redirect("/admin");
  } else if (role === "Candidate") {
    redirect("/candidate");
  } else {
    redirect("/auth/login");
  }
}

export interface ProfileResponse {
  birth_date: string | null;
  preferred_language: string;
  gender: string | null;
}

export interface CandidateCVResponse {
  id: number;
  candidate_id: number;
  title: string;
  summary: string | null;
  file_path: string;
  created_at: string;
}

export async function getUserProfileAction(): Promise<ProfileResponse | null> {
  try {
    return await request<ProfileResponse>("user/profile", {
      method: "GET",
      next: { revalidate: 0 },
    });
  } catch {
    return null;
  }
}

export async function updateUserProfileAction(data: { full_name?: string; birth_date: string | null; preferred_language: string; gender: string | null }): Promise<{ success: boolean; error: string | null }> {
  try {
    const res = await request<ProfileResponse>("user/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    });
    if (res) {
      return { success: true, error: null };
    }
    return { success: false, error: "Unexpected response from server" };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to update profile" };
  }
}

export async function getUserCvsAction(): Promise<CandidateCVResponse[]> {
  try {
    return await request<CandidateCVResponse[]>("user/cvs", {
      method: "GET",
      next: { revalidate: 0 },
    });
  } catch (err) {
    console.error("Failed to fetch user CVs:", err);
    return [];
  }
}

export async function uploadUserCvAction(formData: FormData): Promise<{ success: boolean; error: string | null }> {
  try {
    const res = await request<CandidateCVResponse>("user/cv", {
      method: "POST",
      body: formData,
    });
    if (res && res.id) {
      return { success: true, error: null };
    }
    return { success: false, error: "Unexpected response from server" };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to upload CV" };
  }
}

export async function deleteUserCvAction(cvId: number): Promise<{ success: boolean; error: string | null }> {
  try {
    await request<void>(`user/cv/${cvId}`, {
      method: "DELETE",
    });
    return { success: true, error: null };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to delete CV" };
  }
}

export async function changePasswordAction(data: Record<string, string>): Promise<{ success: boolean; error: string | null }> {
  try {
    await request<{ message: string }>("user/password", {
      method: "PUT",
      body: JSON.stringify(data),
    });
    return { success: true, error: null };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to change password" };
  }
}

export async function setLanguageCookieAction(lang: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set("lang", lang, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365, // 1 year
    sameSite: "lax",
  });
}

export interface CandidateJobMatchResponse {
  cv: {
    id: number;
    title: string;
  };
  job_profile: {
    uuid: string;
    title: string;
    short_description: string | null;
  };
  match_percentage: number;
}

export async function getMatchingJobsAction(limit: number = 10): Promise<CandidateJobMatchResponse[]> {
  try {
    return await request<CandidateJobMatchResponse[]>("user/matching-jobs", {
      method: "GET",
      params: { limit },
      next: { revalidate: 0 },
    });
  } catch (err) {
    console.error("Failed to fetch matching jobs:", err);
    return [];
  }
}

export async function downloadCvAction(filePath: string): Promise<string> {
  try {
    const arrayBuffer = await request<ArrayBuffer>(filePath, {
      method: "GET",
      responseType: "arrayBuffer",
      cache: "no-store",
    });
    
    // Convert binary array buffer to a base64 string on the server side
    const base64 = Buffer.from(arrayBuffer).toString("base64");
    return base64;
  } catch (err) {
    console.error("Failed to download CV file:", err);
    throw new Error(err instanceof Error ? err.message : "Failed to download CV file");
  }
}

export interface MagicLoginState {
  success: boolean;
  error: string | null;
  redirectPath?: string;
}

export async function magicLoginAction(token: string): Promise<MagicLoginState> {
  if (!token) {
    return {
      success: false,
      error: "No access token provided.",
    };
  }

  try {
    const res = await request<LoginResponse>("auth/magic-login", {
      method: "POST",
      headers: {
        "X-Internal-Secret": process.env.INTERNAL_API_SECRET || "",
      },
      body: JSON.stringify({ token }),
    });

    if (res && res.access_token) {
      const payload = decodeJwt(res.access_token);
      const exp = payload?.exp;
      const maxAge = exp ? Math.max(0, exp - Math.floor(Date.now() / 1000)) : 60 * 60 * 24;

      const cookieStore = await cookies();
      cookieStore.set("auth_token", res.access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge,
        sameSite: "lax",
        path: "/",
      });

      // Set language cookie based on user's profile preference
      try {
        const me = await request<UserMeResponse>("auth/me", { method: "GET" });
        const lang = me?.profile?.preferred_language;
        if (lang === "en" || lang === "es") {
          cookieStore.set("lang", lang, {
            path: "/",
            maxAge: 60 * 60 * 24 * 365,
            sameSite: "lax",
          });
        }
      } catch {
        // Non-blocking
      }

      const role = payload?.role; // "Admin", "Interviewer", "Candidate"
      let redirectPath = "/candidate";
      if (role === "Admin") {
        redirectPath = "/admin";
      } else if (role === "Interviewer") {
        redirectPath = "/interviewer";
      }

      return {
        success: true,
        error: null,
        redirectPath,
      };
    }

    return {
      success: false,
      error: "Invalid or expired access link.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Invalid or expired access link.",
    };
  }
}


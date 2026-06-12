"use server";

import { request } from "@/lib/request";

import { PartnerResponse } from "../partners/actions";

export interface JobProfileResponse {
  id: number;
  uuid: string;
  title: string;
  description: string | null;
  short_description: string | null;
  max_messages: number | null;
  system_prompt: string | null;
  is_active: boolean;
  partner_id: number | null;
  partner?: PartnerResponse | null;
  start_at: string | null;
  end_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobProfilesListResponse {
  total: number;
  limit: number;
  offset: number;
  items: JobProfileResponse[];
}

export interface JobProfileCreateRequest {
  title: string;
  description?: string | null;
  short_description?: string | null;
  max_messages?: number | null;
  system_prompt: string;
  partner_id?: number;
  start_at?: string | null;
  end_at?: string | null;
}

export interface JobProfileUpdateRequest {
  title?: string | null;
  description?: string | null;
  short_description?: string | null;
  max_messages?: number | null;
  system_prompt?: string | null;
  partner_id?: number | null;
  start_at?: string | null;
  end_at?: string | null;
}

// Server Action: List job profiles (with search query and pagination)
export async function listJobProfilesAction(params: {
  q?: string;
  limit?: number;
  offset?: number;
  include_inactive?: boolean;
}): Promise<JobProfilesListResponse> {
  return request<JobProfilesListResponse>("job-profiles/", {
    method: "GET",
    params,
    next: { revalidate: 0 }, // Disable Next.js data cache for fresh values
  });
}

// Server Action: Get details of a single job profile
export async function getJobProfileAction(id: number): Promise<JobProfileResponse> {
  return request<JobProfileResponse>(`job-profiles/${id}`, {
    method: "GET",
    next: { revalidate: 0 },
  });
}

// Server Action: Create a new job profile (vacancy template)
export async function createJobProfileAction(
  payload: JobProfileCreateRequest
): Promise<JobProfileResponse> {
  return request<JobProfileResponse>("job-profiles/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// Server Action: Update details of an existing job profile
export async function updateJobProfileAction(
  id: number,
  payload: JobProfileUpdateRequest
): Promise<JobProfileResponse> {
  return request<JobProfileResponse>(`job-profiles/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

// Server Action: Deactivate (soft delete) a job profile
export async function deactivateJobProfileAction(id: number): Promise<JobProfileResponse> {
  return request<JobProfileResponse>(`job-profiles/${id}`, {
    method: "DELETE",
  });
}

export interface PublicJobProfileResponse {
  id: number;
  uuid: string;
  title: string;
  description: string | null;
  short_description: string | null;
  created_at: string;
  tag?: string | null;
}

export interface PublicJobProfilesListResponse {
  total: number;
  limit: number;
  offset: number;
  items: PublicJobProfileResponse[];
}

// Server Action: Get public active job profiles list (safer subset of fields)
export async function getPublicJobProfilesAction(params?: {
  q?: string;
  limit?: number;
  offset?: number;
}): Promise<PublicJobProfilesListResponse> {
  return request<PublicJobProfilesListResponse>("job-profiles/public/", {
    method: "GET",
    params,
    next: { revalidate: 30 }, // Cache public vacancies list for 30 seconds
  });
}

// Server Action: Get details of a single public active job profile by UUID (safer subset of fields)
export async function getPublicJobProfileByUuidAction(uuid: string): Promise<PublicJobProfileResponse> {
  return request<PublicJobProfileResponse>(`job-profiles/public/${uuid}`, {
    method: "GET",
    next: { revalidate: 0 },
  });
}

// Server Action: Get details of a single job profile by UUID (authenticated, including system prompt)
export async function getJobProfileByUuidAction(uuid: string): Promise<JobProfileResponse> {
  return request<JobProfileResponse>(`job-profiles/by-uuid/${uuid}`, {
    method: "GET",
    next: { revalidate: 0 },
  });
}

"use server";

import { request } from "@/lib/request";
import { PartnerResponse } from "../partners/actions";

// API Interface Types
export interface UserResponse {
  id: number;
  full_name: string;
  email: string;
  is_active: boolean;
  role?: {
    id: number;
    name: string;
    description: string | null;
  };
}

export interface JobProfileResponse {
  id: number;
  title: string;
  description: string | null;
  short_description?: string | null;
  max_messages?: number | null;
  system_prompt: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  partner?: PartnerResponse;
}

export interface InterviewListItem {
  id: number;
  uuid: string;
  candidate_id: number;
  job_profile_id: number;
  scheduled_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  status: "pending" | "active" | "completed" | "expired" | "rejected" | "screening_error";
  created_by: number | null;
  score?: number | null;
  summary?: string | null;
  rejection_reason?: string | null;
  cv_screening_feedback?: string | null;
  created_at: string;
  updated_at: string;
  candidate: UserResponse | null;
  job_profile: JobProfileResponse | null;
}

export interface InterviewListResponse {
  total: number;
  limit: number;
  offset: number;
  items: InterviewListItem[];
}

export interface InterviewCreateRequest {
  job_profile_id: number;
  candidate_id?: number | null;
  candidate_email?: string | null;
  candidate_full_name?: string | null;
  scheduled_at?: string | null;
  candidate_cv_id?: number | null;
}

export interface InterviewCreateResponse {
  id: number;
  uuid: string;
  candidate_id: number;
  job_profile_id: number;
  scheduled_at: string | null;
  status: string;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface JobProfilesListResponse {
  total: number;
  limit: number;
  offset: number;
  items: JobProfileResponse[];
}

// Server Action: List interviews with query filters
export async function getInterviewsAction(params: {
  status?: string;
  candidate_email?: string;
  job_profile_id?: number;
  limit?: number;
  offset?: number;
}): Promise<InterviewListResponse> {
  return request<InterviewListResponse>("interviews/", {
    method: "GET",
    params,
    next: { revalidate: 0 }, // Disable Next.js data cache for fresh values
  });
}

// Server Action: Create a new interview invitation
export async function createInterviewAction(
  payload: InterviewCreateRequest
): Promise<InterviewCreateResponse> {
  return request<InterviewCreateResponse>("interviews/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// Server Action: Delete an interview invitation physically
export async function deleteInterviewAction(
  id: number
): Promise<unknown> {
  return request<unknown>(`interviews/${id}`, {
    method: "DELETE",
  });
}

// Server Action: Fetch job vacancies (profiles) for the creation dropdown list
export async function getJobProfilesAction(): Promise<JobProfilesListResponse> {
  return request<JobProfilesListResponse>("job-profiles/", {
    method: "GET",
    params: { limit: 100 }, // Fetch up to 100 vacancies
    next: { revalidate: 60 }, // Cache job profiles list for 60 seconds
  });
}

export interface RescheduleInterviewRequest {
  scheduled_at: string;
}

// Server Action: Reschedule an interview's date/time
export async function rescheduleInterviewAction(
  id: number,
  payload: RescheduleInterviewRequest
): Promise<unknown> {
  return request<unknown>(`interviews/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export interface UpdateInterviewStatusRequest {
  status: "pending" | "active" | "completed" | "expired" | "rejected" | "screening_error";
}

// Server Action: Update interview's status manually
export async function updateInterviewStatusAction(
  id: number,
  payload: UpdateInterviewStatusRequest
): Promise<unknown> {
  return request<unknown>(`interviews/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

// Server Action: Get the latest active interview
export async function getLatestActiveInterviewAction(): Promise<InterviewListItem> {
  return request<InterviewListItem>("interviews/latest/active", {
    method: "GET",
    next: { revalidate: 0 },
  });
}

// Server Action: Clear all messages for an interview
export async function clearInterviewMessagesAction(uuid: string): Promise<unknown> {
  return request<unknown>(`interviews/${uuid}/clear_messages`, {
    method: "POST",
  });
}

export interface InterviewMessageResponse {
  id: number;
  interview_id: number;
  role: "ai" | "human";
  content: string;
  created_at: string;
}

export interface InterviewMessageListResponse {
  total: number;
  limit: number;
  offset: number;
  items: InterviewMessageResponse[];
}

// Server Action: Get detailed interview by database ID
export async function getInterviewByIdAction(id: number): Promise<InterviewListItem> {
  return request<InterviewListItem>(`interviews/${id}`, {
    method: "GET",
    next: { revalidate: 0 },
  });
}

// Server Action: Get messages for a specific interview by database ID (paginated)
export async function getInterviewMessagesAction(
  interviewId: number,
  params: { limit?: number; offset?: number }
): Promise<InterviewMessageListResponse> {
  return request<InterviewMessageListResponse>(`interviews/${interviewId}/messages`, {
    method: "GET",
    params,
    next: { revalidate: 0 },
  });
}

// Server Action: Get detailed interview by UUID (public/candidate-facing)
export async function getInterviewByUuidAction(uuid: string): Promise<InterviewListItem> {
  return request<InterviewListItem>(`interviews/by-uuid/${uuid}`, {
    method: "GET",
    next: { revalidate: 0 },
  });
}

// Server Action: Schedule a pending interview (set date + activate)
export async function scheduleInterviewAction(
  id: number,
  scheduledAt: string
): Promise<unknown> {
  return request<unknown>(`interviews/${id}`, {
    method: "PUT",
    body: JSON.stringify({
      scheduled_at: scheduledAt,
      status: "active",
    }),
  });
}

// Feedback Types
export interface InterviewFeedbackResponse {
  id: number;
  interview_id: number;
  user_id: number;
  rating: number;
  comments: string | null;
  created_at: string;
  updated_at: string;
}

export interface InterviewFeedbackDetailResponse extends InterviewFeedbackResponse {
  user?: UserResponse | null;
}

// Server Action: Submit feedback for an interview
export async function submitInterviewFeedbackAction(
  interviewId: number,
  payload: { rating: number; comments?: string | null }
): Promise<InterviewFeedbackResponse> {
  return request<InterviewFeedbackResponse>(`interviews/${interviewId}/feedback`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// Server Action: Retrieve all feedback for an interview
export async function getInterviewFeedbackAction(
  interviewId: number
): Promise<InterviewFeedbackDetailResponse[]> {
  return request<InterviewFeedbackDetailResponse[]>(`interviews/${interviewId}/feedback`, {
    method: "GET",
    next: { revalidate: 0 },
  });
}

// Server Action: Start/Activate a pending interview by UUID
export async function startInterviewAction(uuid: string): Promise<InterviewListItem> {
  return request<InterviewListItem>(`interviews/by-uuid/${uuid}/start`, {
    method: "POST",
  });
}


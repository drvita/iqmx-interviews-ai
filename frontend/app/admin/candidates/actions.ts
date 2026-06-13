"use server";

import { request } from "@/lib/request";
import { UserResponse, UserCreateRequest, UserUpdateRequest } from "../users/actions";

// Get Candidate Role ID from environment or fallback to "3" (seed ID)
export async function getCandidateRoleId(): Promise<number> {
  const roleId = process.env.CANDIDATE_ROLE_ID || "3";
  return parseInt(roleId, 10);
}

// Server Action: List all candidates
export async function listCandidatesAction(params?: {
  skip?: number;
  limit?: number;
}): Promise<UserResponse[]> {
  const candidateRoleId = await getCandidateRoleId();
  
  return request<UserResponse[]>("user/", {
    method: "GET",
    params: {
      ...params,
      roles: String(candidateRoleId),
    },
    next: { revalidate: 0 },
  });
}

// Server Action: Create a candidate
export async function createCandidateAction(
  payload: Omit<UserCreateRequest, "role_id">
): Promise<UserResponse> {
  const candidateRoleId = await getCandidateRoleId();

  const fullPayload: UserCreateRequest = {
    ...payload,
    role_id: candidateRoleId,
  };

  return request<UserResponse>("user/", {
    method: "POST",
    body: JSON.stringify(fullPayload),
  });
}

export interface UserIdentityResponse {
  id: number;
  provider: string;
  provider_user_id: string;
  created_at: string;
}

export interface ProfileResponse {
  id: number;
  birth_date: string | null;
  gender: string | null;
  preferred_language: string;
}

export interface UserDetailResponse extends UserResponse {
  profile?: ProfileResponse;
  identities?: UserIdentityResponse[];
}

export interface CandidateUpdateRequest extends Omit<UserUpdateRequest, "role_id"> {
  birth_date?: string | null;
  gender?: string | null;
  preferred_language?: string | null;
}

// Server Action: Get candidate detail with profile and identities
export async function getCandidateDetailAction(id: number): Promise<UserDetailResponse> {
  return request<UserDetailResponse>(`user/${id}`, {
    method: "GET",
    next: { revalidate: 0 },
  });
}

// Server Action: Update candidate details
export async function updateCandidateAction(
  id: number,
  payload: CandidateUpdateRequest
): Promise<UserDetailResponse> {
  return request<UserDetailResponse>(`user/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

// Server Action: Delete a candidate
export async function deleteCandidateAction(id: number): Promise<UserResponse> {
  return request<UserResponse>(`user/${id}`, {
    method: "DELETE",
  });
}


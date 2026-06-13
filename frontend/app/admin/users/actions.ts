"use server";

import { request } from "@/lib/request";

import { PartnerResponse } from "../partners/actions";

export interface RoleResponse {
  id: number;
  name: string;
  description: string | null;
}

export interface UserResponse {
  id: number;
  role_id: number;
  partner_id: number | null;
  full_name: string;
  email: string;
  phone: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  role?: RoleResponse;
  partner?: PartnerResponse;
}

export interface UserCreateRequest {
  role_id: number;
  partner_id?: number | null;
  full_name: string;
  email: string;
  is_active?: boolean;
  password: string;
}

export interface UserUpdateRequest {
  role_id?: number | null;
  partner_id?: number | null;
  full_name?: string | null;
  email?: string | null;
  is_active?: boolean | null;
  password?: string | null;
}

// Server Action: List users
export async function listUsersAction(params?: {
  skip?: number;
  limit?: number;
  roles?: string;
}): Promise<UserResponse[]> {
  return request<UserResponse[]>("user/", {
    method: "GET",
    params,
    next: { revalidate: 0 },
  });
}

// Server Action: Get single user details
export async function getUserAction(id: number): Promise<UserResponse> {
  return request<UserResponse>(`user/${id}`, {
    method: "GET",
    next: { revalidate: 0 },
  });
}

// Server Action: Create a new user
export async function createUserAction(payload: UserCreateRequest): Promise<UserResponse> {
  return request<UserResponse>("user/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// Server Action: Update user details
export async function updateUserAction(
  id: number,
  payload: UserUpdateRequest
): Promise<UserResponse> {
  return request<UserResponse>(`user/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

// Server Action: Delete a user
export async function deleteUserAction(id: number): Promise<UserResponse> {
  return request<UserResponse>(`user/${id}`, {
    method: "DELETE",
  });
}

// Server Action: Get available non-candidate roles
export async function getRolesAction(): Promise<RoleResponse[]> {
  return request<RoleResponse[]>("user/roles", {
    method: "GET",
    next: { revalidate: 0 },
  });
}

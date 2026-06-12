"use server";

import { request } from "@/lib/request";

export interface PartnerResponse {
  id: number;
  name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PartnerCreateRequest {
  name: string;
  is_active?: boolean;
}

export interface PartnerUpdateRequest {
  name?: string;
  is_active?: boolean;
}

// Server Action: List partners
export async function listPartnersAction(params?: {
  skip?: number;
  limit?: number;
}): Promise<PartnerResponse[]> {
  return request<PartnerResponse[]>("partners/", {
    method: "GET",
    params,
    next: { revalidate: 0 },
  });
}

// Server Action: Get single partner details
export async function getPartnerAction(id: number): Promise<PartnerResponse> {
  return request<PartnerResponse>(`partners/${id}`, {
    method: "GET",
    next: { revalidate: 0 },
  });
}

// Server Action: Create a new partner
export async function createPartnerAction(payload: PartnerCreateRequest): Promise<PartnerResponse> {
  return request<PartnerResponse>("partners/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// Server Action: Update partner details
export async function updatePartnerAction(
  id: number,
  payload: PartnerUpdateRequest
): Promise<PartnerResponse> {
  return request<PartnerResponse>(`partners/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

// Server Action: Soft delete a partner
export async function deletePartnerAction(id: number): Promise<PartnerResponse> {
  return request<PartnerResponse>(`partners/${id}`, {
    method: "DELETE",
  });
}

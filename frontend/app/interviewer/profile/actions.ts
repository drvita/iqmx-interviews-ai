"use server";

import { request } from "@/lib/request";

// Action: Delete a user identity by ID (generic — any provider)
export async function deleteIdentityAction(
  identityId: number
): Promise<{ success: boolean; error?: string }> {
  try {
    await request<{ success: boolean }>(`user/identities/${identityId}`, {
      method: "DELETE",
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete identity.",
    };
  }
}

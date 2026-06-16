"use server";

import { request } from "@/lib/request";

export interface TelegramCodeResponse {
  code: string;
  expires_in: number;
  expires_at: string;
}

// Action: Generate Telegram verification code
export async function requestTelegramCodeAction(): Promise<{
  success: boolean;
  code?: string;
  expires_in?: number;
  expires_at?: string;
  error?: string;
}> {
  try {
    const res = await request<TelegramCodeResponse>("user/telegram-code", {
      method: "POST",
    });
    return {
      success: true,
      code: res.code,
      expires_in: res.expires_in,
      expires_at: res.expires_at,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to generate connection code.",
    };
  }
}

// Action: Remove specific provider integration (e.g. telegram)
export async function unlinkProviderAction(provider: string): Promise<{ success: boolean; error?: string }> {
  try {
    await request<{ success: boolean }>(`user/unlink/${provider}`, {
      method: "DELETE",
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : `Failed to unlink ${provider} account.`,
    };
  }
}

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

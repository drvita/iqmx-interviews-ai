export interface JwtPayload {
  sub: string;
  role: string;
  exp?: number;
  [key: string]: unknown;
}

/**
 * Standardized cross-runtime JWT payload decoder.
 * Works seamlessly in both standard Node.js and Edge Runtime environments.
 */
export function decodeJwt(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = parts[1];
    // Base64Url to Base64 conversion
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = atob(base64);
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

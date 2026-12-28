import { getAuthToken } from "@/lib/authCookie";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export class ApiError extends Error {
  public readonly status: number;
  public readonly details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

function getCookieValue(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const prefix = `${name}=`;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(prefix));
  return match ? decodeURIComponent(match.slice(prefix.length)) : undefined;
}

export interface ApiFetchOptions extends RequestInit {
  /** Override the `x-org-id` header instead of reading `current_org_id` cookie. */
  orgId?: string;
}

/**
 * Centralized browser API client for calling the standalone Kounta Express backend.
 * Automatically attaches Bearer JWT (`kounta_token`) and `x-org-id` header.
 */
export async function apiFetch<T>(
  endpoint: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const { orgId: explicitOrgId, headers: customHeaders, ...fetchOptions } = options;

  const token = getAuthToken();
  const orgId = explicitOrgId ?? getCookieValue("current_org_id");
  const headers = new Headers(customHeaders);

  if (!headers.has("Content-Type") && fetchOptions.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (orgId) {
    headers.set("x-org-id", orgId);
  }

  const normalizedEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const res = await fetch(`${API_BASE_URL}${normalizedEndpoint}`, {
    ...fetchOptions,
    headers,
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new ApiError(
      res.status,
      errorData.error || `API error: ${res.statusText}`,
      errorData.details
    );
  }

  return res.json() as Promise<T>;
}

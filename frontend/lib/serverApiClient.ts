import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE_NAME } from "@/lib/authCookie";

export const SERVER_API_BASE_URL =
  process.env.INTERNAL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000/api";

export interface SessionUser {
  id: string;
  email: string;
  fullName?: string;
}

export class ServerApiError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ServerApiError";
    this.status = status;
  }
}

export interface ServerApiFetchOptions extends RequestInit {
  orgId?: string;
}

/**
 * Server-side fetch helper for Next.js Server Components.
 * Forwards the `kounta_token` Bearer JWT and `x-org-id` header to Express.
 */
export async function serverApiFetch<T>(
  endpoint: string,
  options: ServerApiFetchOptions = {}
): Promise<T> {
  const { orgId: explicitOrgId, headers: customHeaders, ...fetchOptions } = options;

  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  const orgId = explicitOrgId ?? cookieStore.get("current_org_id")?.value;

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
  const res = await fetch(`${SERVER_API_BASE_URL}${normalizedEndpoint}`, {
    ...fetchOptions,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new ServerApiError(
      res.status,
      errorData.error || `API error: ${res.statusText}`
    );
  }

  return res.json() as Promise<T>;
}

/**
 * Validates the current `kounta_token` cookie against Express `GET /api/auth/me`.
 */
export async function getServerSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const res = await serverApiFetch<{ user: SessionUser }>("/auth/me");
    return res.user ?? null;
  } catch {
    return null;
  }
}

/**
 * Ensures an authenticated user and active organization ID exist for Server Components.
 */
export async function requireServerOrgContext(loginNext?: string): Promise<{
  userId: string;
  email: string;
  fullName: string;
  orgId: string;
}> {
  const user = await getServerSessionUser();
  if (!user) {
    redirect(loginNext ? `/login?next=${encodeURIComponent(loginNext)}` : "/login");
  }

  const cookieStore = await cookies();
  let orgId = cookieStore.get("current_org_id")?.value;

  if (!orgId) {
    try {
      const { data: orgs } = await serverApiFetch<{ data: Array<{ id: string }> }>(
        "/organizations"
      );
      orgId = orgs?.[0]?.id;
    } catch {
      // Handled below via onboarding redirect
    }
  }

  if (!orgId) {
    redirect("/onboarding");
  }

  return {
    userId: user.id,
    email: user.email,
    fullName: user.fullName || "",
    orgId,
  };
}

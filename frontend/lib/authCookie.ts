export const AUTH_COOKIE_NAME = "kounta_token";
const ONE_WEEK_SECONDS = 60 * 60 * 24 * 7;

export function getAuthToken(): string | undefined {
  if (typeof document === "undefined") return undefined;
  const prefix = `${AUTH_COOKIE_NAME}=`;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(prefix));
  return match ? decodeURIComponent(match.slice(prefix.length)) : undefined;
}

export function setAuthToken(token: string): void {
  if (typeof document === "undefined") return;
  document.cookie = `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}; path=/; max-age=${ONE_WEEK_SECONDS}; SameSite=Lax`;
}

export function clearAuthToken(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${AUTH_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
  document.cookie = `current_org_id=; path=/; max-age=0; SameSite=Lax`;
  localStorage.removeItem("current_org_id");
}

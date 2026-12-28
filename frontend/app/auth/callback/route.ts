import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/authCookie";
import { SERVER_API_BASE_URL } from "@/lib/serverApiClient";

const ONE_WEEK_SECONDS = 60 * 60 * 24 * 7;

function buildSafeNextUrl(origin: string, rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return `${origin}/`;
  }
  return `${origin}${rawNext}`;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const nextParam = searchParams.get("next");
  const redirectTarget = buildSafeNextUrl(origin, nextParam);

  // 1. Direct JWT passed back from Express Google OAuth2 callback
  const directToken = searchParams.get("token");
  if (directToken) {
    const response = NextResponse.redirect(redirectTarget);
    response.cookies.set(AUTH_COOKIE_NAME, directToken, {
      path: "/",
      maxAge: ONE_WEEK_SECONDS,
      sameSite: "lax",
    });
    return response;
  }

  // 2. Magic-link invite token -> exchange via Express /api/auth/verify-magic-link
  const magicToken = searchParams.get("magic_token");
  if (magicToken) {
    try {
      const verifyRes = await fetch(`${SERVER_API_BASE_URL}/auth/verify-magic-link`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: magicToken }),
        cache: "no-store",
      });

      if (verifyRes.ok) {
        const data = (await verifyRes.json()) as { token?: string };
        if (data.token) {
          const response = NextResponse.redirect(redirectTarget);
          response.cookies.set(AUTH_COOKIE_NAME, data.token, {
            path: "/",
            maxAge: ONE_WEEK_SECONDS,
            sameSite: "lax",
          });
          return response;
        }
      }
    } catch (err) {
      console.error("Magic link verification error:", err);
    }

    // Expired/used magic link — send invitee to request a fresh link if accept-invite token is present
    if (nextParam?.includes("token=")) {
      const match = nextParam.match(/token=([^&]+)/);
      if (match?.[1]) {
        return NextResponse.redirect(
          `${origin}/auth/request-invite-link?token=${encodeURIComponent(decodeURIComponent(match[1]))}`
        );
      }
    }
  }

  return NextResponse.redirect(`${origin}/login?error=Could+not+authenticate+user`);
}

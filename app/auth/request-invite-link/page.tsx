"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Mail, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

function RequestInviteLinkContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleResend() {
    if (!token) return;
    setStatus("loading");
    setErrorMsg("");

    try {
      const res = await fetch("/api/auth/resend-invite-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Unknown error");
      setStatus("sent");
    } catch (err: any) {
      setErrorMsg(err.message);
      setStatus("error");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
      <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-gray-100">
        {status === "sent" ? (
          <>
            <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-bold text-gray-900 mb-2">Check your email</h1>
            <p className="text-sm text-gray-500">
              We've sent a fresh sign-in link to your email address. Click it to accept the invitation.
              The link expires in 1 hour.
            </p>
          </>
        ) : (
          <>
            <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Mail className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-bold text-gray-900 mb-2">Your sign-in link expired</h1>
            <p className="text-sm text-gray-500 mb-6">
              The invitation link has expired or was already used. Click below to get a fresh one sent to your email.
            </p>

            {status === "error" && (
              <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-3 mb-4 text-left">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {errorMsg}
              </div>
            )}

            <button
              onClick={handleResend}
              disabled={status === "loading" || !token}
              className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 bg-[#3E4095] hover:bg-[#343680] disabled:opacity-60 text-white font-semibold rounded-xl text-sm shadow-md transition-all"
            >
              {status === "loading" ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Sending…</>
              ) : (
                <><Mail className="w-4 h-4" /> Send me a new sign-in link</>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// This page is shown when a user arrives at /auth/accept-invite without a session
// (e.g. the magic link expired). It lets them request a fresh magic link using
// only the invite token — no password needed.
export default function RequestInviteLinkPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center p-4 bg-gray-50" />}>
      <RequestInviteLinkContent />
    </Suspense>
  );
}

"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Mail, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { apiFetch } from "@/lib/apiClient";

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
      await apiFetch("/invitations/resend", {
        method: "POST",
        body: JSON.stringify({ token }),
      });
      setStatus("sent");
    } catch (err: any) {
      setErrorMsg(err.message || "Unknown error");
      setStatus("error");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-bg">
      <div className="bg-surface p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-line">
        {status === "sent" ? (
          <>
            <div className="w-16 h-16 bg-success-bg text-success rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-bold text-ink mb-2">Check your email</h1>
            <p className="text-sm text-muted">
              We&apos;ve sent a fresh sign-in link to your email address. Click it to accept the invitation.
              The link expires in 1 hour.
            </p>
          </>
        ) : (
          <>
            <div className="w-16 h-16 bg-brand-yellow-bg text-brand-yellow-text rounded-full flex items-center justify-center mx-auto mb-4">
              <Mail className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-bold text-ink mb-2">Your sign-in link expired</h1>
            <p className="text-sm text-muted mb-6">
              The invitation link has expired or was already used. Click below to get a fresh one sent to your email.
            </p>

            {status === "error" && (
              <div className="flex items-center gap-2 text-sm text-danger bg-danger-bg border border-danger/30 rounded-lg px-4 py-3 mb-4 text-left">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {errorMsg}
              </div>
            )}

            <button
              onClick={handleResend}
              disabled={status === "loading" || !token}
              className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 bg-primary hover:bg-primary-hover disabled:opacity-60 text-white font-semibold rounded-xl text-sm shadow-md transition-all"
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

export default function RequestInviteLinkPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center p-4 bg-bg" />}>
      <RequestInviteLinkContent />
    </Suspense>
  );
}

"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/apiClient";

interface WaitlistFormProps {
  source: "hero" | "footer";
}

export default function WaitlistForm({ source }: WaitlistFormProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setStatus("error");
      setMessage("Please enter your email address.");
      return;
    }

    setStatus("loading");
    setMessage("");

    try {
      const data = await apiFetch<{ message?: string }>("/waitlist", {
        method: "POST",
        body: JSON.stringify({ email: trimmed, source }),
      });

      setStatus("success");
      setMessage(
        data?.message ||
          "You're on the list. We'll email you when your workspace invite is ready."
      );
      setEmail("");
    } catch (err) {
      setStatus("error");
      if (err instanceof ApiError) {
        setMessage(err.message || "Could not join the waitlist. Please try again.");
      } else {
        setMessage("Network error. Please try again in a moment.");
      }
    }
  };

  if (status === "success") {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-[12px] border border-success/30 bg-success-bg px-4 py-3.5 text-sm font-medium text-success max-w-lg"
      >
        <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{message}</span>
      </div>
    );
  }

  const inputId = `waitlist-email-${source}`;

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-lg space-y-2.5" noValidate>
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="flex-1">
          <label htmlFor={inputId} className="sr-only">
            Work email address
          </label>
          <input
            id={inputId}
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (status === "error") setStatus("idle");
            }}
            placeholder="you@company.com"
            disabled={status === "loading"}
            className="block w-full min-h-[48px] rounded-full border border-line-control bg-surface px-5 py-3 text-sm text-ink placeholder:text-muted transition-colors duration-150 focus:border-primary disabled:opacity-60"
          />
        </div>
        <button
          type="submit"
          disabled={status === "loading"}
          className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-on-primary transition-colors duration-150 hover:bg-primary-hover active:translate-y-[1px] disabled:opacity-60"
        >
          {status === "loading" ? "Joining…" : "Join Waitlist"}
          {status !== "loading" && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
        </button>
      </div>
      {status === "error" && (
        <p role="alert" className="text-xs font-medium text-danger px-2">
          {message}
        </p>
      )}
    </form>
  );
}

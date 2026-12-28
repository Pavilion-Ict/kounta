"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/apiClient";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      await apiFetch("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setSuccess(true);
    } catch (err: any) {
      setError(err?.message || "Failed to send reset link.");
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className="text-center">
        <h2 className="text-2xl font-bold text-ink mb-4">Check your email</h2>
        <p className="text-muted mb-6">
          If an account exists for that email, we&apos;ve sent you a password reset link.
        </p>
        <Link href="/login" className="font-medium text-primary-text hover:underline text-sm">
          Return to sign in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-center mb-2">
        <img src="/icon.png" alt="Kounta Logo" className="w-12 h-12 object-contain" />
      </div>
      <h2 className="mt-2 text-center text-3xl font-extrabold text-ink">
        Reset your password
      </h2>
      <p className="mt-2 text-center text-sm text-muted">
        Or{" "}
        <Link href="/login" className="font-medium text-primary-text hover:underline">
          return to sign in
        </Link>
      </p>

      <form className="mt-8 space-y-6" onSubmit={handleReset}>
        {error && (
          <div className="bg-danger-bg text-danger border border-danger/30 p-3 rounded-md text-sm">
            {error}
          </div>
        )}
        <div className="rounded-md shadow-sm -space-y-px">
          <div>
            <label className="sr-only">Email address</label>
            <input
              type="email"
              required
              className="appearance-none rounded-md relative block w-full px-3 py-2 border border-line-control bg-bg placeholder-muted text-ink focus:outline-none focus:ring-primary focus:border-primary focus:z-10 sm:text-sm"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        <div>
          <button
            type="submit"
            disabled={isLoading}
            className="group relative w-full flex justify-center py-2.5 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50"
          >
            {isLoading ? "Sending..." : "Send reset link"}
          </button>
        </div>
      </form>
    </div>
  );
}

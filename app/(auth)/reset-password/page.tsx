"use client";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/apiClient";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError("Reset token is missing from this link.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await apiFetch("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setSuccess(true);
      setTimeout(() => router.push("/login"), 1500);
    } catch (err: any) {
      setError(err?.message || "Failed to reset password.");
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className="text-center">
        <h2 className="text-2xl font-bold text-ink mb-3">Password updated</h2>
        <p className="text-muted mb-4">Redirecting you to sign in…</p>
        <Link href="/login" className="text-sm font-medium text-primary-text hover:underline">
          Go to sign in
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
        Choose a new password
      </h2>
      <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
        {error && (
          <div className="bg-danger-bg text-danger border border-danger/30 p-3 rounded-md text-sm">
            {error}
          </div>
        )}
        <div className="rounded-md shadow-sm -space-y-px">
          <input
            type="password"
            required
            minLength={6}
            className="appearance-none rounded-none relative block w-full px-3 py-2 border border-line-control bg-bg placeholder-muted text-ink rounded-t-md focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
            placeholder="New password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <input
            type="password"
            required
            minLength={6}
            className="appearance-none rounded-none relative block w-full px-3 py-2 border border-line-control bg-bg placeholder-muted text-ink rounded-b-md focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>
        <button
          type="submit"
          disabled={isLoading || !token}
          className="w-full flex justify-center py-2.5 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary-hover disabled:opacity-50"
        >
          {isLoading ? "Updating..." : "Reset Password"}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="text-center text-sm text-gray-500">Loading...</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}

import { redirect } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, AlertCircle, Building2, ArrowRight } from "lucide-react";
import SetOrgCookie from "@/components/SetOrgCookie";
import {
  getServerSessionUser,
  serverApiFetch,
  ServerApiError,
} from "@/lib/serverApiClient";

interface AcceptInviteProps {
  searchParams: Promise<{ token?: string }>;
}

interface AcceptInviteResponse {
  success: boolean;
  organization: {
    id: string;
    name: string;
    slug: string;
    logo_url: string | null;
  };
  role: string;
}

export default async function AcceptInvitePage({ searchParams }: AcceptInviteProps) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-bg">
        <div className="bg-surface p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-line">
          <div className="w-16 h-16 bg-danger-bg text-danger rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold text-ink mb-2">Invalid Invitation Link</h1>
          <p className="text-sm text-muted mb-6">
            This invitation link is missing a required token. Please check the email link and try again.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center justify-center w-full px-4 py-2.5 bg-primary hover:bg-primary-hover text-white font-medium rounded-xl text-sm transition-colors"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  const user = await getServerSessionUser();
  if (!user) {
    redirect(`/auth/request-invite-link?token=${encodeURIComponent(token)}`);
  }

  let result: AcceptInviteResponse | null = null;
  let errorStatus: number | null = null;

  try {
    result = await serverApiFetch<AcceptInviteResponse>("/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
  } catch (err) {
    errorStatus = err instanceof ServerApiError ? err.status : 500;
  }

  if (errorStatus === 404) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-bg">
        <div className="bg-surface p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-line">
          <div className="w-16 h-16 bg-danger-bg text-danger rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold text-ink mb-2">Invitation Not Found</h1>
          <p className="text-sm text-muted mb-6">
            This invitation token is invalid or has expired. Please ask the business owner to re-send your invitation.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center w-full px-4 py-2.5 bg-surface-subtle hover:bg-line text-ink font-medium rounded-xl text-sm transition-colors"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (errorStatus === 409) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-bg">
        <div className="bg-surface p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-line">
          <div className="w-16 h-16 bg-brand-yellow-bg text-brand-yellow-text rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold text-ink mb-2">Invitation Already Used</h1>
          <p className="text-sm text-muted mb-6">
            This invitation was already accepted.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center w-full px-4 py-2.5 bg-primary hover:bg-primary-hover text-white font-medium rounded-xl text-sm transition-colors"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (!result || errorStatus) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-bg">
        <div className="bg-surface p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-line">
          <div className="w-16 h-16 bg-danger-bg text-danger rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold text-ink mb-2">Failed to Accept Invitation</h1>
          <p className="text-sm text-muted mb-6">
            Something went wrong while linking your account. Please try again or contact support.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center w-full px-4 py-2.5 bg-surface-subtle text-ink font-medium rounded-xl text-sm"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const orgName = result.organization?.name || "the business";
  const roleLabel = result.role === "owner" ? "Owner" : "Staff";

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-bg">
      <SetOrgCookie orgId={result.organization.id} />
      <div className="bg-surface p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-line animate-in fade-in zoom-in-95 duration-300">
        <div className="w-16 h-16 bg-success-bg text-success rounded-full flex items-center justify-center mx-auto mb-5 shadow-inner">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary-tint text-primary-text mb-3">
          <Building2 className="w-3.5 h-3.5" />
          {roleLabel} Access Granted
        </div>
        <h1 className="text-2xl font-bold text-ink mb-2">Welcome to {orgName}!</h1>
        <p className="text-sm text-muted mb-6 leading-relaxed">
          You have successfully joined as <strong>{roleLabel}</strong>. You can now access all records and tools for this business.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl text-sm shadow-md transition-all hover:shadow-lg"
        >
          Enter Workspace
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

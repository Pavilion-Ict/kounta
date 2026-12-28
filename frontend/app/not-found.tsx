import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
    return (
        <div className="min-h-screen bg-bg text-ink flex items-center justify-center px-4 py-12">
            <div className="w-full max-w-md rounded-[12px] border border-line bg-surface p-8">
                <p className="font-mono text-sm font-semibold text-primary-text tabular-nums">
                    404
                </p>
                <h1 className="mt-2 text-2xl font-semibold leading-tight text-ink">
                    Page not found in this{" "}
                    <mark className="ledger-mark">ledger</mark>
                </h1>
                <p className="mt-3 text-base text-muted">
                    The route you asked for does not exist or has been moved. Return to
                    your workspace overview to continue recording entries.
                </p>
                <div className="mt-6">
                    <Link
                        href="/"
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition-colors duration-150 hover:bg-primary-hover"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        Return to Overview
                    </Link>
                </div>
            </div>
        </div>
    );
}


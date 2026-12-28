import type { UnpaidBalanceData } from "@/types/api";
import UnpaidBalanceTracker from "@/components/UnpaidBalanceTracker";
import { requireServerOrgContext, serverApiFetch } from "@/lib/serverApiClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Unpaid Balances — Kounta",
  description: "Track customer balances, debtor aging, and record payments.",
};

export default async function UnpaidBalancesPage() {
  const { orgId } = await requireServerOrgContext("/unpaid-balances");
  const data = await serverApiFetch<UnpaidBalanceData>("/unpaid-balances", { orgId });

  return (
    <div className="min-h-screen bg-bg">
      <UnpaidBalanceTracker initialData={data} />
    </div>
  );
}

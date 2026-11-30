import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { getUnpaidBalances } from "@/app/actions/unpaid-balances";
import UnpaidBalanceTracker from "@/components/UnpaidBalanceTracker";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Unpaid Balances — Kounta",
  description: "Track customer balances, debtor aging, and record payments.",
};

export default async function UnpaidBalancesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/unpaid-balances");
  }

  const cookieStore = await cookies();
  const orgId = cookieStore.get("current_org_id")?.value;

  if (!orgId) {
    redirect("/onboarding");
  }

  const data = await getUnpaidBalances();

  return (
    <div className="min-h-screen bg-gray-50/50">
      <UnpaidBalanceTracker initialData={data} />
    </div>
  );
}

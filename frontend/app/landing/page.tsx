import { getServerSessionUser } from "@/lib/serverApiClient";
import LandingPage from "@/components/LandingPage";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Kounta — Business & Operations Ledger",
  description:
    "Daily sales, production cost, stock logs, and unpaid client balances in one bound workspace.",
};

export default async function PublicLandingPage() {
  const user = await getServerSessionUser();
  return <LandingPage isSignedIn={!!user} />;
}

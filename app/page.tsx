import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getServerSessionUser, serverApiFetch } from "@/lib/serverApiClient";
import DashboardView from "@/components/dashboard/DashboardView";
import type { DashboardData } from "@/components/dashboard/DashboardView";
import AppShell from "@/components/AppShell";
import LandingPage from "@/components/LandingPage";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getServerSessionUser();

  if (!user) {
    return <LandingPage isSignedIn={false} />;
  }

  const cookieStore = await cookies();
  let orgId = cookieStore.get("current_org_id")?.value;

  if (!orgId) {
    try {
      const { data: orgs } = await serverApiFetch<{ data: Array<{ id: string }> }>(
        "/organizations"
      );
      orgId = orgs?.[0]?.id;
    } catch (err) {
      console.error("Failed to resolve organizations from Express API:", err);
    }
  }

  if (!orgId) {
    redirect("/onboarding");
  }

  const data = await serverApiFetch<DashboardData>("/dashboard/stats", { orgId });

  return (
    <AppShell>
      <DashboardView data={data} />
    </AppShell>
  );
}

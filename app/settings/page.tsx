import SettingsClient from "./SettingsClient";
import { requireServerOrgContext, serverApiFetch } from "@/lib/serverApiClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Settings — Kounta",
  description: "Manage your business profile, team members, and account settings.",
};

export default async function SettingsPage() {
  const { userId, email, fullName, orgId } = await requireServerOrgContext("/settings");

  const [orgRes, profileRes] = await Promise.all([
    serverApiFetch<{
      data: {
        id: string;
        name: string;
        slug: string;
        logo_url: string | null;
        role: "owner" | "staff";
      };
    }>("/organizations/current", { orgId }),
    serverApiFetch<{
      data: { id: string; email: string; fullName: string };
    }>("/account/profile"),
  ]);

  const org = orgRes.data;
  const profile = profileRes.data;
  const role = org?.role || "staff";

  return (
    <SettingsClient
      initialOrg={{
        id: org?.id || orgId,
        name: org?.name || "Your Business",
        slug: org?.slug || "",
        logo_url: org?.logo_url ?? null,
      }}
      initialUser={{
        id: userId,
        email: profile?.email || email,
        fullName: profile?.fullName || fullName,
      }}
      isOwner={role === "owner"}
      role={role}
    />
  );
}

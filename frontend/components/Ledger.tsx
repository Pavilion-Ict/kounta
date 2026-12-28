import LedgerDashboard from "./LedgerDashboard";
import { requireServerOrgContext, serverApiFetch } from "@/lib/serverApiClient";

function resolveLedgerSlug(tableName: string): "publishing" | "digital-prints" {
  return tableName === "publishing_ledger" ? "publishing" : "digital-prints";
}

export default async function Ledger({
  tableName,
  title,
}: {
  tableName: string;
  title: string;
}) {
  const { orgId } = await requireServerOrgContext();
  const slug = resolveLedgerSlug(tableName);

  const [entriesRes, copRes] = await Promise.all([
    serverApiFetch<{ data: any[] }>(`/ledgers/${slug}`, { orgId }),
    slug === "digital-prints"
      ? serverApiFetch<{ data: any[] }>("/cop/digital-prints", { orgId })
      : Promise.resolve({ data: [] as any[] }),
  ]);

  return (
    <LedgerDashboard
      tableName={tableName}
      title={title}
      initialEntries={entriesRes.data || []}
      initialCopEntries={copRes.data || []}
    />
  );
}

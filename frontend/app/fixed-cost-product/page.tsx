import FixedCostProductDashboard from "@/components/FixedCostProductDashboard";
import { requireServerOrgContext, serverApiFetch } from "@/lib/serverApiClient";

export const dynamic = "force-dynamic";

type CatalogueItem = {
  id: string;
  service_name: string;
  cop_rate: number;
  organization_id: string;
};

export default async function FixedCostProductPage() {
  const { orgId } = await requireServerOrgContext("/fixed-cost-product");

  const [ledgerRes, catalogueRes, stockRes] = await Promise.all([
    serverApiFetch<{ data: any[] }>("/ledgers/publishing", { orgId }),
    serverApiFetch<{ data: CatalogueItem[] }>("/catalogue", { orgId }),
    serverApiFetch<{ data: any[] }>("/inventory", { orgId }),
  ]);

  const catalogueMap = (catalogueRes.data || []).reduce(
    (acc, item) => {
      acc[item.service_name] = { cop: item.cop_rate };
      return acc;
    },
    {} as Record<string, { cop: number }>
  );

  // If catalogue is empty (first run before setup), provide defaults
  const finalCatalogue =
    Object.keys(catalogueMap).length > 0
      ? catalogueMap
      : {
          Printing: { cop: 380 },
          "Soft Binding": { cop: 150 },
          "Hard Binding": { cop: 429 },
          "Binding - Stitch": { cop: 250 },
          Embossing: { cop: 120 },
          Lamination: { cop: 90 },
          Editing: { cop: 500 },
          Pantry: { cop: 200 },
          Scanning: { cop: 60 },
          Photocopying: { cop: 10 },
          Custom: { cop: 0 },
        };

  return (
    <div className="min-h-screen bg-bg">
      <header className="bg-surface border-b border-line">
        <div className="max-w-4xl mx-auto px-6 py-4 flex justify-between items-center" />
      </header>

      <main className="py-8">
        <FixedCostProductDashboard
          initialRows={ledgerRes.data || []}
          initialCatalogue={finalCatalogue}
          initialStockLogs={stockRes.data || []}
        />
      </main>
    </div>
  );
}

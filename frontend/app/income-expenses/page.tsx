import Link from "next/link";
import IncomeExpenseLedger from "@/components/IncomeExpenseLedger";
import { requireServerOrgContext, serverApiFetch } from "@/lib/serverApiClient";

export const dynamic = "force-dynamic";

export default async function IncomeExpensePage() {
  const { orgId } = await requireServerOrgContext("/income-expenses");

  const [expenseRes, incomeRes] = await Promise.all([
    serverApiFetch<{ data: any[] }>("/finance/expenses", { orgId }),
    serverApiFetch<{ data: any[] }>("/finance/income", { orgId }),
  ]);

  return (
    <div className="min-h-screen bg-bg p-4 sm:p-8 font-sans">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-10 bg-surface p-6 sm:p-8 rounded-2xl border border-line">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="w-10 h-10 bg-surface-subtle hover:bg-line rounded-xl flex items-center justify-center text-ink transition-colors border border-line"
            >
              &larr;
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-ink tracking-tight">
                Additional Income & Expenses
              </h1>
              <p className="text-muted mt-1 font-medium">
                Manage all company-wide expenses and other income sources.
              </p>
            </div>
          </div>
        </div>

        <IncomeExpenseLedger
          initialExpenses={expenseRes.data || []}
          initialIncome={incomeRes.data || []}
        />
      </div>
    </div>
  );
}

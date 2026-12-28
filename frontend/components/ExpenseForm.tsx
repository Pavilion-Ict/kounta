"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/apiClient";
import { ArrowDownCircle } from "lucide-react";

export default function ExpenseForm({ path }: { path: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const inputClass = "block w-full rounded-lg border border-line-control bg-bg px-3 py-2 text-sm text-ink shadow-sm placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 transition-colors";
  const labelClass = "block text-xs font-medium text-muted mb-1.5";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void path;
    const form = e.currentTarget;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    setLoading(true);
    try {
      await apiFetch("/finance/expenses", {
        method: "POST",
        body: JSON.stringify(data),
      });
      form.reset();
      router.refresh();
    } catch (error) {
      alert("Failed to add expense");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-surface p-6 rounded-2xl shadow-sm border border-line flex flex-col h-full">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-line">
        <span className="w-6 h-6 rounded-lg bg-danger-bg flex items-center justify-center"><ArrowDownCircle className="w-3.5 h-3.5 text-danger" /></span>
        <h2 className="text-base font-semibold text-ink">Add expense</h2>
      </div>

      <div className="space-y-4 flex-grow">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Date</label>
            <input name="entry_date" type="date" required className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Amount (₦)</label>
            <input name="amount" type="number" step="0.01" required className={inputClass} placeholder="e.g. 5000" />
          </div>
        </div>

        <div>
          <label className={labelClass}>Category</label>
          <input name="category" type="text" className={inputClass} placeholder="e.g. Utilities, Logistics" />
        </div>

        <div>
          <label className={labelClass}>Description</label>
          <input name="description" type="text" required className={inputClass} placeholder="e.g. Paid for fuel" />
        </div>
      </div>

      <button type="submit" disabled={loading} className="w-full mt-6 bg-primary hover:bg-primary-hover text-white font-semibold text-sm py-2.5 px-4 rounded-lg transition-colors shadow-sm disabled:opacity-50">
        {loading ? "Saving..." : "Save Expense"}
      </button>
    </form>
  );
}

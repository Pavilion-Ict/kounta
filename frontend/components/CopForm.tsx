"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/apiClient";
import { useOrganization } from "@/components/providers/OrganizationProvider";
import { Zap } from "lucide-react";

export default function CopForm({ tableName }: { tableName: string }) {
  const router = useRouter();
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split('T')[0]);
  const [item, setItem] = useState("");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { currentOrg } = useOrganization();

  const inputClass = "block w-full rounded-lg border border-line-control bg-bg px-3 py-2 text-sm text-ink shadow-sm placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 transition-colors";
  const labelClass = "block text-xs font-medium text-muted mb-1.5";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (!currentOrg) throw new Error("No organization selected");
      void tableName;
      await apiFetch("/cop/digital-prints", {
        method: "POST",
        orgId: currentOrg.id,
        body: JSON.stringify({
          entryDate,
          item,
          note,
          amount: parseFloat(amount),
        }),
      });
      // Reset form
      setEntryDate(new Date().toISOString().split('T')[0]);
      setItem("");
      setNote("");
      setAmount("");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-surface p-6 rounded-2xl shadow-sm border border-line">
      <h3 className="text-base font-semibold text-ink mb-4 flex items-center gap-2">
        <span className="w-6 h-6 rounded-lg bg-brand-yellow-bg flex items-center justify-center"><Zap className="w-3.5 h-3.5 text-brand-yellow-text" /></span>
        Add production cost
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <div>
          <label className={labelClass}>Date</label>
          <input
            type="date"
            required
            className={inputClass}
            value={entryDate}
            onChange={(e) => setEntryDate(e.target.value)}
          />
        </div>
        
        <div>
          <label className={labelClass}>Cost Item</label>
          <input
            type="text"
            required
            placeholder="e.g. Transportation, Paper"
            className={inputClass}
            value={item}
            onChange={(e) => setItem(e.target.value)}
          />
        </div>

        <div>
          <label className={labelClass}>Note (Optional)</label>
          <input
            type="text"
            placeholder="Additional details..."
            className={inputClass}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <div>
          <label className={labelClass}>Amount (₦)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            required
            placeholder="0.00"
            className={inputClass}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
      </div>

      <div className="flex justify-between items-center mt-6">
        {error ? <p className="text-red-500 text-sm font-medium">{error}</p> : <div />}
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 bg-primary text-white rounded-lg font-semibold text-sm shadow-sm hover:bg-primary-hover disabled:opacity-50 transition-colors"
        >
          {loading ? "Saving..." : "Add Cost Item"}
        </button>
      </div>
    </form>
  );
}

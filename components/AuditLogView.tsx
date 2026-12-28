"use client";

import { useState, useEffect } from "react";
import type { AuditLogItem } from "@/types/api";
import { apiFetch } from "@/lib/apiClient";
import {
  History,
  Trash2,
  PlusCircle,
  Edit3,
  RefreshCw,
  Search,
  Filter,
  Eye,
  X,
  FileText,
  Calendar,
} from "lucide-react";

export default function AuditLogView() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selectedSnapshot, setSelectedSnapshot] = useState<AuditLogItem | null>(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "50",
        ...(actionFilter ? { action: actionFilter } : {}),
      });
      const res = await apiFetch<{ data: AuditLogItem[]; total: number }>(
        `/audit-logs?${params.toString()}`
      );
      setLogs(res.data || []);
      setTotal(res.total || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, actionFilter]);

  const filteredLogs = logs.filter((log) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      log.user_email?.toLowerCase().includes(q) ||
      log.entity_title?.toLowerCase().includes(q) ||
      log.entity_type?.toLowerCase().includes(q) ||
      log.action?.toLowerCase().includes(q)
    );
  });

  const formatEntityName = (name: string) => {
    const map: Record<string, string> = {
      publishing_ledger: "Fixed Cost Ledger",
      digital_prints_ledger: "Non-Fixed Cost Ledger",
      digital_prints_cop: "Digital Prints COP",
      company_expenses: "Company Expense",
      company_income: "Company Income",
      publishing_catalogue: "Catalogue",
      inventory_record: "Inventory Record",
    };
    return map[name] || name.replace(/_/g, " ");
  };

  const getActionBadge = (action: string) => {
    switch (action) {
      case "CREATE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success">
            <PlusCircle className="w-3 h-3" /> Created
          </span>
        );
      case "UPDATE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-tint text-primary-text">
            <Edit3 className="w-3 h-3" /> Updated
          </span>
        );
      case "DELETE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger">
            <Trash2 className="w-3 h-3" /> Soft Deleted
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface-subtle text-muted">
            {action}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-ink flex items-center gap-2">
            <History className="w-5 h-5 text-primary-text" />
            Activity & Audit Trail
          </h3>
          <p className="text-sm text-muted">
            Immutable log of all operational events. Deleted items are permanently preserved here for inspection.
          </p>
        </div>
        <button
          onClick={() => fetchLogs()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-surface border border-line-control rounded-lg text-ink hover:bg-surface-subtle transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-bg p-3 rounded-xl border border-line">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search activity, email, or item..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-surface border border-line-control rounded-lg text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-muted mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Action:
          </span>
          {[
            { label: "All", value: "ALL" },
            { label: "Deletions", value: "DELETE" },
            { label: "Updates", value: "UPDATE" },
            { label: "Creations", value: "CREATE" },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => {
                setActionFilter(tab.value);
                setPage(1);
              }}
              className={`px-3 py-1 text-xs font-medium rounded-lg transition ${
                actionFilter === tab.value
                  ? "bg-primary text-white shadow-xs"
                  : "bg-surface text-muted border border-line hover:bg-surface-subtle hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Logs Table */}
      <div className="overflow-hidden border border-line rounded-xl bg-surface shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-subtle text-muted uppercase tracking-wider font-semibold border-b border-line">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Summary / Details</th>
                <th className="px-4 py-3 text-right">Data Snapshot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-primary-text" />
                    Loading audit trail...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted">
                    <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    No audit logs recorded for this criteria.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const dateStr = new Date(log.created_at).toLocaleString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <tr
                      key={log.id}
                      className="hover:bg-surface-subtle/60 transition-colors"
                    >
                      <td className="px-4 py-3 whitespace-nowrap text-muted flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-muted" />
                        {dateStr}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-medium text-ink">
                          {log.user_email || "System"}
                        </div>
                        {log.user_role && (
                          <span className="text-[10px] text-muted uppercase tracking-wider">
                            {log.user_role}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {getActionBadge(log.action)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-medium text-ink">
                        {formatEntityName(log.entity_type)}
                      </td>
                      <td className="px-4 py-3 text-muted max-w-xs truncate font-mono text-[11px]">
                        {log.entity_title || "—"}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {log.snapshot ? (
                          <button
                            onClick={() => setSelectedSnapshot(log)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-primary-text hover:bg-primary-tint rounded-md transition"
                          >
                            <Eye className="w-3.5 h-3.5" /> View Data
                          </button>
                        ) : (
                          <span className="text-muted text-[11px]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Snapshot Modal */}
      {selectedSnapshot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-surface rounded-2xl shadow-2xl max-w-2xl w-full border border-line overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 border-b border-line flex items-center justify-between bg-bg">
              <div>
                <h4 className="font-semibold text-ink flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary-text" />
                  Preserved Record Snapshot
                </h4>
                <p className="text-xs text-muted">
                  {formatEntityName(selectedSnapshot.entity_type)} • {selectedSnapshot.action} by {selectedSnapshot.user_email}
                </p>
              </div>
              <button
                onClick={() => setSelectedSnapshot(null)}
                className="p-1 rounded-lg hover:bg-surface-subtle text-muted"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto font-mono text-xs text-ink bg-bg rounded-lg m-4 border border-line">
              <pre className="whitespace-pre-wrap break-all">
                {JSON.stringify(selectedSnapshot.snapshot, null, 2)}
              </pre>
            </div>

            <div className="px-6 py-3 border-t border-line flex justify-end bg-bg">
              <button
                onClick={() => setSelectedSnapshot(null)}
                className="px-4 py-1.5 text-xs font-semibold bg-primary hover:bg-primary-hover text-white rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { getAuditLogs, AuditLogItem } from "@/app/actions/audit";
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
      const res = await getAuditLogs(page, 50, actionFilter);
      setLogs(res.data);
      setTotal(res.total);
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
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            <PlusCircle className="w-3 h-3" /> Created
          </span>
        );
      case "UPDATE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
            <Edit3 className="w-3 h-3" /> Updated
          </span>
        );
      case "DELETE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
            <Trash2 className="w-3 h-3" /> Soft Deleted
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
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
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-500" />
            Activity & Audit Trail
          </h3>
          <p className="text-sm text-gray-500">
            Immutable log of all operational events. Deleted items are permanently preserved here for inspection.
          </p>
        </div>
        <button
          onClick={() => fetchLogs()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-gray-50 p-3 rounded-xl border border-gray-200">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search activity, email, or item..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-gray-500 mr-1 flex items-center gap-1">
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
                  ? "bg-indigo-600 text-[#ffffff] shadow-xs"
                  : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Logs Table */}
      <div className="overflow-hidden border border-gray-200 rounded-xl bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-500 uppercase tracking-wider font-semibold border-b border-gray-200">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Summary / Details</th>
                <th className="px-4 py-3 text-right">Data Snapshot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />
                    Loading audit trail...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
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
                      className="hover:bg-gray-50/80 transition-colors"
                    >
                      <td className="px-4 py-3 whitespace-nowrap text-gray-500 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        {dateStr}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-medium text-gray-900">
                          {log.user_email || "System"}
                        </div>
                        {log.user_role && (
                          <span className="text-[10px] text-gray-400 uppercase tracking-wider">
                            {log.user_role}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {getActionBadge(log.action)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-medium text-gray-700">
                        {formatEntityName(log.entity_type)}
                      </td>
                      <td className="px-4 py-3 text-gray-600 max-w-xs truncate font-mono text-[11px]">
                        {log.entity_title || "—"}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {log.snapshot ? (
                          <button
                            onClick={() => setSelectedSnapshot(log)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-md transition"
                          >
                            <Eye className="w-3.5 h-3.5" /> View Data
                          </button>
                        ) : (
                          <span className="text-gray-400 text-[11px]">—</span>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-gray-200 overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
              <div>
                <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-500" />
                  Preserved Record Snapshot
                </h4>
                <p className="text-xs text-gray-500">
                  {formatEntityName(selectedSnapshot.entity_type)} • {selectedSnapshot.action} by {selectedSnapshot.user_email}
                </p>
              </div>
              <button
                onClick={() => setSelectedSnapshot(null)}
                className="p-1 rounded-lg hover:bg-gray-200 text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto font-mono text-xs text-gray-800 bg-gray-50 rounded-lg m-4 border border-gray-200">
              <pre className="whitespace-pre-wrap break-all">
                {JSON.stringify(selectedSnapshot.snapshot, null, 2)}
              </pre>
            </div>

            <div className="px-6 py-3 border-t border-gray-200 flex justify-end bg-gray-50">
              <button
                onClick={() => setSelectedSnapshot(null)}
                className="px-4 py-1.5 text-xs font-semibold bg-primary text-[#ffffff] rounded-lg hover:opacity-90"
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

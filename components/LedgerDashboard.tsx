"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import LedgerForm from "./LedgerForm";
import CopForm from "./CopForm";
import SummaryPanel from "./SummaryPanel";
import { generateReceipt, exportLedgerPDF } from "@/lib/pdfUtils";
import { exportLedgerEntries } from "@/lib/exportUtils";
import { apiFetch } from "@/lib/apiClient";
import { useOrganization } from "@/components/providers/OrganizationProvider";
import { StatCard } from "@/components/dashboard/stat-card";
import { formatCurrency } from "@/lib/format";
import { BarChart3, Download, Search, ChevronLeft, ChevronRight, Calendar, X, FileText, Trash2, Receipt, FileSpreadsheet, ChevronDown } from "lucide-react";

type Entry = {
  id: string;
  created_at: string;
  entry_date?: string;
  client_name: string;
  description: string;
  qty: number;
  price: number;
  payment_method: string;
  delivery_method: string;
  balance?: number;
  note?: string;
  users: { username: string } | null;
};

type CopEntry = {
  id: string;
  created_at: string;
  entry_date?: string;
  item: string;
  note: string;
  amount: number;
  users: { username: string } | null;
};

const getLocalDate = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function LedgerDashboard({ 
  tableName, 
  title, 
  initialEntries,
  initialCopEntries
}: { 
  tableName: string; 
  title: string; 
  initialEntries: Entry[];
  initialCopEntries: CopEntry[];
}) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState(getLocalDate());
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [deliveryFilter, setDeliveryFilter] = useState("all");
  const [showSummary, setShowSummary] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [exportFrom, setExportFrom] = useState(getLocalDate());
  const [exportTo, setExportTo] = useState(getLocalDate());
  const [entryToDelete, setEntryToDelete] = useState<string | null>(null);
  const [copEntryToDelete, setCopEntryToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { currentOrg, isOwner } = useOrganization();

  const [selectedEntries, setSelectedEntries] = useState<Set<string>>(new Set());

  const uniqueClientNames = useMemo(() => {
    const names = new Set<string>();
    initialEntries.forEach(e => {
      if (e.client_name) names.add(e.client_name.trim());
    });
    return Array.from(names).sort();
  }, [initialEntries]);

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedEntries);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedEntries(newSet);
  };

  const todayStr = getLocalDate();

  const handlePrevDay = () => {
    if (!dateFilter) return;
    const d = new Date(dateFilter);
    d.setDate(d.getDate() - 1);
    setDateFilter(d.toISOString().split('T')[0]);
  };

  const handleNextDay = () => {
    if (!dateFilter) return;
    const d = new Date(dateFilter);
    d.setDate(d.getDate() + 1);
    setDateFilter(d.toISOString().split('T')[0]);
  };

  const filteredEntries = useMemo(() => {
    return initialEntries.filter((entry) => {
      if (paymentFilter !== "all" && entry.payment_method !== paymentFilter) return false;
      if (deliveryFilter !== "all" && entry.delivery_method !== deliveryFilter) return false;

      if (dateFilter) {
        const entryDate = (entry.entry_date ? new Date(entry.entry_date) : new Date(entry.created_at)).toISOString().split('T')[0];
        if (entryDate !== dateFilter) return false;
      }

      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase();
        const searchString = `
          ${entry.client_name} 
          ${entry.description} 
          ${entry.payment_method} 
          ${entry.delivery_method} 
          ${entry.note || ''}
          ${entry.users?.username || ''}
          ${entry.qty}
          ${entry.price}
          ${entry.balance || ''}
          ${entry.entry_date || ''}
          ${new Date(entry.created_at).toLocaleDateString()}
        `.toLowerCase();
        
        if (!searchString.includes(query)) return false;
      }
      return true;
    });
  }, [initialEntries, searchQuery, paymentFilter, deliveryFilter, dateFilter]);

  const filteredCopEntries = useMemo(() => {
    return initialCopEntries.filter((entry) => {
      if (dateFilter) {
        const entryDate = (entry.entry_date ? new Date(entry.entry_date) : new Date(entry.created_at)).toISOString().split('T')[0];
        if (entryDate !== dateFilter) return false;
      }
      return true;
    });
  }, [initialCopEntries, dateFilter]);

  const totalRevenue = filteredEntries.reduce((sum, e) => {
    return title.includes("Digital Prints") 
      ? sum + Number(e.price)
      : sum + (Number(e.qty) * Number(e.price));
  }, 0);
  const totalCop = filteredCopEntries.reduce((sum, e) => sum + Number(e.amount), 0);
  
  const grossProfit = totalRevenue - totalCop;
  // Net profit is handled globally now

  const pathName = `/${tableName.replace('_ledger', '').replace('_', '-')}`;

  const handleExportPDF = () => {
    exportLedgerPDF({
      filteredRows: filteredEntries,
      totalRevenue,
      totalCop,
      copRows: filteredCopEntries,
      filterDate: dateFilter,
      title
    });
  };

  const inputClass = "block w-full rounded-lg border border-line-control bg-bg px-3 py-2 text-sm text-ink shadow-sm placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 transition-colors";
  const selectClass = "block w-full rounded-lg border border-line-control bg-bg px-3 py-2 text-sm text-ink shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 transition-colors appearance-none";

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 relative">
      
      {/* Modals */}
      {showSummary && (
        <SummaryPanel 
          rows={initialEntries} 
          copRows={initialCopEntries} 
          onClose={() => setShowSummary(false)} 
          title={title}
        />
      )}

      {(entryToDelete || copEntryToDelete) && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-line rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-danger-bg text-danger rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-ink mb-2">Delete Entry?</h3>
              <p className="text-sm text-muted mb-6">
                Are you sure you want to permanently delete this record? This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button 
                  disabled={isDeleting}
                  onClick={() => {
                    setEntryToDelete(null);
                    setCopEntryToDelete(null);
                  }}
                  className="flex-1 py-2.5 px-4 bg-surface-subtle hover:bg-line text-ink font-bold rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button 
                  disabled={isDeleting}
                  onClick={async () => {
                    setIsDeleting(true);
                    try {
                      if (!currentOrg) throw new Error("No organization selected");
                      const slug = tableName === "publishing_ledger" ? "publishing" : "digital-prints";
                      if (entryToDelete) {
                        await apiFetch(`/ledgers/${slug}/${entryToDelete}`, {
                          method: "DELETE",
                          orgId: currentOrg.id,
                        });
                      }
                      if (copEntryToDelete) {
                        await apiFetch(`/cop/digital-prints/${copEntryToDelete}`, {
                          method: "DELETE",
                          orgId: currentOrg.id,
                        });
                      }
                      setEntryToDelete(null);
                      setCopEntryToDelete(null);
                      router.refresh();
                    } catch (e) {
                      alert("Failed to delete entry");
                    } finally {
                      setIsDeleting(false);
                    }
                  }}
                  className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors disabled:opacity-50"
                >
                  {isDeleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        <div className="flex flex-wrap items-center gap-3">
          
          <div className="flex items-center bg-surface border border-line rounded-xl shadow-sm h-full min-h-[44px] overflow-hidden">
            <button 
              onClick={handlePrevDay}
              disabled={!dateFilter}
              className="px-3 sm:px-4 py-2 hover:bg-surface-subtle border-r border-line text-muted disabled:opacity-30 transition-colors"
              title="Previous Day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center px-3 gap-2">
              <Calendar className="w-4 h-4 text-muted hidden sm:block" />
              
              {dateFilter !== todayStr && (
                <button 
                  onClick={() => setDateFilter(todayStr)}
                  className="text-xs font-bold bg-surface-subtle hover:bg-line text-ink px-2 py-1 rounded-md transition-colors"
                >
                  Today
                </button>
              )}

              <input 
                type="date" 
                value={dateFilter} 
                onChange={(e) => setDateFilter(e.target.value)} 
                className="bg-transparent border-none text-sm font-bold focus:ring-0 text-ink outline-none w-auto max-w-[135px] p-0"
              />
              {dateFilter && (
                <button 
                  onClick={() => setDateFilter('')} 
                  className="text-muted hover:text-danger font-bold px-1 text-lg leading-none transition-colors"
                  title="View All Dates"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button 
              onClick={handleNextDay}
              disabled={!dateFilter || dateFilter === todayStr}
              className="px-3 sm:px-4 py-2 hover:bg-surface-subtle border-l border-line text-muted disabled:opacity-30 transition-colors"
              title="Next Day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button onClick={() => setShowSummary(true)} className="px-5 py-2.5 bg-surface border border-line text-ink rounded-xl text-sm font-bold shadow-sm hover:bg-surface-subtle flex items-center gap-2 h-full min-h-[44px] transition-colors">
            <BarChart3 className="w-4 h-4" /> Summary
          </button>

          {/* Export Dropdown */}
          <div className="relative">
            <button 
              onClick={() => {
                if (!showExportMenu && dateFilter) {
                  setExportFrom(dateFilter);
                  setExportTo(dateFilter);
                }
                setShowExportMenu(!showExportMenu);
              }} 
              className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-bold shadow-sm hover:bg-primary-hover flex items-center gap-2 h-full min-h-[44px]"
            >
              <Download className="w-4 h-4" /> Export <ChevronDown className="w-3.5 h-3.5 opacity-80" />
            </button>
            {showExportMenu && (
              <div className="absolute right-0 mt-2 w-72 bg-surface rounded-2xl shadow-xl border border-line z-30 p-4 space-y-3 text-xs">
                <div className="font-semibold text-ink text-xs uppercase tracking-wider">
                  Export Date Range
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-medium text-muted mb-1">From</label>
                    <input
                      type="date"
                      value={exportFrom}
                      onChange={(e) => setExportFrom(e.target.value)}
                      className="w-full px-2 py-1.5 border border-line-control bg-bg text-ink rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-muted mb-1">To</label>
                    <input
                      type="date"
                      value={exportTo}
                      onChange={(e) => setExportTo(e.target.value)}
                      className="w-full px-2 py-1.5 border border-line-control bg-bg text-ink rounded-lg text-xs"
                    />
                  </div>
                </div>
                <div className="border-t border-line pt-2 space-y-1">
                  <button
                    onClick={() => {
                      const rangeEntries = initialEntries.filter((e) => {
                        const d = e.entry_date || e.created_at.split("T")[0];
                        return (!exportFrom || d >= exportFrom) && (!exportTo || d <= exportTo);
                      });
                      const rangeCops = initialCopEntries.filter((c) => {
                        const d = c.entry_date || c.created_at.split("T")[0];
                        return (!exportFrom || d >= exportFrom) && (!exportTo || d <= exportTo);
                      });
                      if (rangeEntries.length === 0 && rangeCops.length === 0) {
                        alert("No records found in this date range.");
                        return;
                      }
                      exportLedgerEntries("xlsx", title, rangeEntries, rangeCops);
                      setShowExportMenu(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-surface-subtle rounded-lg flex items-center gap-2 text-ink font-medium"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-success" />
                    Excel (.xlsx)
                  </button>
                  <button
                    onClick={() => {
                      const rangeEntries = initialEntries.filter((e) => {
                        const d = e.entry_date || e.created_at.split("T")[0];
                        return (!exportFrom || d >= exportFrom) && (!exportTo || d <= exportTo);
                      });
                      if (rangeEntries.length === 0) {
                        alert("No records found in this date range.");
                        return;
                      }
                      exportLedgerEntries("csv", title, rangeEntries);
                      setShowExportMenu(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-surface-subtle rounded-lg flex items-center gap-2 text-ink font-medium"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-primary-text" />
                    CSV (.csv)
                  </button>
                  <button
                    onClick={() => {
                      const rangeEntries = initialEntries.filter((e) => {
                        const d = e.entry_date || e.created_at.split("T")[0];
                        return (!exportFrom || d >= exportFrom) && (!exportTo || d <= exportTo);
                      });
                      const rangeCops = initialCopEntries.filter((c) => {
                        const d = c.entry_date || c.created_at.split("T")[0];
                        return (!exportFrom || d >= exportFrom) && (!exportTo || d <= exportTo);
                      });
                      if (rangeEntries.length === 0 && rangeCops.length === 0) {
                        alert("No records found in this date range.");
                        return;
                      }
                      const rev = rangeEntries.reduce((s, r) => s + Number(r.price || 0), 0);
                      const cop = rangeCops.reduce((s, r) => s + Number(r.amount || 0), 0);
                      exportLedgerPDF({
                        filteredRows: rangeEntries,
                        totalRevenue: rev,
                        totalCop: cop,
                        copRows: rangeCops,
                        filterDate: exportFrom === exportTo ? exportFrom : `${exportFrom} to ${exportTo}`,
                        title,
                      });
                      setShowExportMenu(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-surface-subtle rounded-lg flex items-center gap-2 text-ink font-medium"
                  >
                    <FileText className="w-4 h-4 text-danger" />
                    PDF Document
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Revenue" value={formatCurrency(totalRevenue)} />
        <StatCard label="Cost of production" value={formatCurrency(totalCop)} />
        <StatCard label="Gross profit" value={formatCurrency(grossProfit)} />
        <StatCard label="Entries" value={String(filteredEntries.length)} deltaLabel="today" />
      </div>

      {/* Forms */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
        <LedgerForm tableName={tableName} clientNames={uniqueClientNames} />
        <CopForm tableName={tableName} />
      </div>


      {/* Filters & Search */}
      <div className="bg-surface p-4 rounded-xl shadow-sm border border-line mb-6 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="w-full md:w-1/3 relative">
          <Search className="w-4 h-4 absolute left-3 top-3 text-muted" />
          <input 
            type="text" 
            placeholder="Search all fields..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${inputClass} pl-10`}
          />
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)} className={selectClass}>
            <option value="all">All Payments</option>
            <option value="Transfer">Transfer</option>
            <option value="Cash">Cash</option>
            <option value="POS">POS</option>
            <option value="Cheque">Cheque</option>
            <option value="Credit">Credit</option>
          </select>
          <select value={deliveryFilter} onChange={(e) => setDeliveryFilter(e.target.value)} className={selectClass}>
            <option value="all">All Deliveries</option>
            <option value="Pick Up">Pick Up</option>
            <option value="Dispatch">Dispatch</option>
            <option value="Express Delivery">Express Delivery</option>
            <option value="Evening Delivery">Evening Delivery</option>
            <option value="Walk-In">Walk-In</option>
          </select>
        </div>
      </div>

      {/* Sales Table */}
      <div className="bg-surface rounded-xl shadow-sm border border-line overflow-hidden mb-8">
        <div className="bg-surface-subtle px-4 py-3 border-b border-line flex justify-between items-center">
          <h3 className="text-xs font-medium text-ink">Sales records</h3>
          {selectedEntries.size > 0 && (
            <button onClick={() => {
              const rowsToPrint = filteredEntries.filter((e) => selectedEntries.has(e.id));
              generateReceipt(rowsToPrint, title, true); 
            }} className="px-3 py-1.5 bg-primary text-white rounded-lg text-xs font-bold shadow-sm hover:bg-primary-hover flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5" /> Generate Receipt ({selectedEntries.size})
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-line text-ink">
            <thead className="bg-bg">
              <tr>
                <th className="px-4 py-3.5">
                  <input type="checkbox" onChange={(e) => {
                    if (e.target.checked) setSelectedEntries(new Set(filteredEntries.map((e) => e.id)));
                    else setSelectedEntries(new Set());
                  }} checked={selectedEntries.size === filteredEntries.length && filteredEntries.length > 0} className="rounded text-primary focus:ring-primary" />
                </th>
                <th className="px-4 py-3.5 text-left text-xs font-medium text-muted">Date</th>
                <th className="px-4 py-3.5 text-left text-xs font-medium text-muted">Client Name</th>
                <th className="px-4 py-3.5 text-left text-xs font-medium text-muted">Description</th>
                <th className="px-4 py-3.5 text-right text-xs font-medium text-muted">Qty</th>
                <th className="px-4 py-3.5 text-right text-xs font-medium text-muted">Price</th>
                {!title.includes("Digital Prints") && <th className="px-4 py-3.5 text-right text-xs font-medium text-muted">Total</th>}
                <th className="px-4 py-3.5 text-right text-xs font-medium text-muted">Balance</th>
                <th className="px-4 py-3.5 text-center text-xs font-medium text-muted">Payment</th>
                <th className="px-4 py-3.5 text-center text-xs font-medium text-muted">Delivery</th>
                <th className="px-4 py-3.5 text-left text-xs font-medium text-muted">Note</th>
                <th className="px-4 py-3.5 text-right text-xs font-medium text-muted">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-surface divide-y divide-line">
              {filteredEntries.length > 0 ? (
                filteredEntries.map((entry) => {
                  const total = Number(entry.qty) * Number(entry.price);
                  return (
                    <tr key={entry.id} className={`group hover:bg-surface-subtle/60 transition-colors ${selectedEntries.has(entry.id) ? 'bg-primary-tint/50' : ''}`}>
                      <td className="px-4 py-3.5">
                        <input type="checkbox" checked={selectedEntries.has(entry.id)} onChange={() => toggleSelection(entry.id)} className="rounded text-primary focus:ring-primary" />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm text-muted">
                        <span className="font-bold text-ink block">
                          {entry.entry_date ? new Date(entry.entry_date).toLocaleDateString() : new Date(entry.created_at).toLocaleDateString()}
                        </span>
                        <span className="text-xs text-muted">
                          Logged: {new Date(entry.created_at).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-sm font-medium text-ink">{entry.client_name}</td>
                      <td className="px-4 py-3.5 text-sm text-muted max-w-[200px] truncate">{entry.description}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm text-right text-ink">{entry.qty}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm text-right text-ink tabular-nums">{formatCurrency(Number(entry.price))}</td>
                      {!title.includes("Digital Prints") && <td className="px-4 py-3.5 whitespace-nowrap text-sm text-right font-bold text-ink tabular-nums">{formatCurrency(total)}</td>}
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm text-right font-bold text-muted tabular-nums">{formatCurrency(Number(entry.balance || 0))}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm text-center">
                        <span className={`px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full 
                          ${entry.payment_method === 'Credit' ? 'bg-brand-yellow-bg text-brand-yellow-text' : 
                            entry.payment_method === 'Cash' ? 'bg-brand-cyan-bg text-brand-cyan-text' : 
                            entry.payment_method === 'POS' ? 'bg-primary-tint text-primary-text' : 
                            entry.payment_method === 'Transfer' ? 'bg-success-bg text-success' : 
                            'bg-brand-pink-bg text-brand-pink-text'}`}>
                          {entry.payment_method}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm text-center text-muted capitalize">
                        {entry.delivery_method}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-muted max-w-[150px] truncate" title={entry.note}>
                        {entry.note || '-'}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => generateReceipt(entry, title, false, { name: currentOrg?.name, logoUrl: currentOrg?.logo_url })} className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-surface-subtle transition-colors" title="Generate receipt"><Receipt className="w-4 h-4" /></button>
                          {isOwner && (
                            <button onClick={() => setEntryToDelete(entry.id)} className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-danger-bg transition-colors" title="Delete"><Trash2 className="w-4 h-4" /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={12} className="px-4 py-8 text-center">
                    <div className="flex flex-col items-center justify-center text-muted space-y-3">
                      <FileText className="w-10 h-10 text-muted" />
                      <p className="text-sm">No matching records found.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* COP Table */}
      <div className="bg-surface rounded-xl shadow-sm border border-line overflow-hidden">
        <div className="bg-surface-subtle px-4 py-3 border-b border-line flex justify-between items-center">
          <h3 className="text-xs font-medium text-ink">Production costs (COP)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-line">
            <thead className="bg-bg">
              <tr>
                <th className="px-4 py-3.5 text-left text-xs font-medium text-muted">Date</th>
                <th className="px-4 py-3.5 text-left text-xs font-medium text-muted">Cost Item</th>
                <th className="px-4 py-3.5 text-left text-xs font-medium text-muted">Note</th>
                <th className="px-4 py-3.5 text-right text-xs font-medium text-muted">Amount</th>
                <th className="px-4 py-3.5 text-left text-xs font-medium text-muted">Admin</th>
                <th className="px-4 py-3.5 text-right text-xs font-medium text-muted">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-surface divide-y divide-line">
              {filteredCopEntries.length > 0 ? (
                filteredCopEntries.map((entry) => (
                  <tr key={entry.id} className="group hover:bg-surface-subtle/60 transition-colors">
                    <td className="px-4 py-3.5 whitespace-nowrap text-sm text-muted">
                      <span className="font-bold text-ink block">
                        {entry.entry_date ? new Date(entry.entry_date).toLocaleDateString() : new Date(entry.created_at).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-sm font-medium text-ink">{entry.item}</td>
                    <td className="px-4 py-3.5 text-sm text-muted">{entry.note || "—"}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-sm text-right font-bold text-ink tabular-nums">
                      {formatCurrency(Number(entry.amount))}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-sm text-muted">
                      {entry.users?.username || 'Unknown'}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-sm text-right">
                      {isOwner && (
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={() => setCopEntryToDelete(entry.id)} 
                            className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-danger-bg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted">
                    <div className="flex flex-col items-center justify-center text-muted space-y-3">
                      <FileText className="w-10 h-10 text-muted" />
                      <p className="text-sm">No production costs recorded.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr className="bg-bg border-t-2 border-line">
                <td colSpan={3} className="px-4 py-3.5 text-right text-xs font-medium text-muted">Total COP</td>
                <td className="px-4 py-3.5 text-right font-bold text-ink text-lg tabular-nums">{formatCurrency(totalCop)}</td>
                <td colSpan={2}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

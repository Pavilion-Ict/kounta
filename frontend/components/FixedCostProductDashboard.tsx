"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import SummaryPanel from "./SummaryPanel";
import { generateReceipt, exportPublishingPDF } from "@/lib/pdfUtils";
import { exportLedgerEntries } from "@/lib/exportUtils";
import { apiFetch } from "@/lib/apiClient";
import { useOrganization } from "@/components/providers/OrganizationProvider";
import { StatCard } from "@/components/dashboard/stat-card";
import { formatCurrency } from "@/lib/format";
import { BarChart3, Download, Search, ChevronLeft, ChevronRight, Calendar, X, Package, Settings, FileText, Trash2, Receipt, FileSpreadsheet, ChevronDown } from "lucide-react";

const getLocalDate = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function FixedCostProductDashboard({ 
  initialRows, 
  initialCatalogue, 
  initialStockLogs,
  title = "Fixed Cost Product"
}: any) {
  const router = useRouter();
  const [catalogue, setCatalogue] = useState<any>(initialCatalogue);
  const [stockLogs, setStockLogs] = useState<any[]>(initialStockLogs);
  const { currentOrg, isOwner } = useOrganization();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState(getLocalDate());
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [exportFrom, setExportFrom] = useState(getLocalDate());
  const [exportTo, setExportTo] = useState(getLocalDate());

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
  const [deliveryFilter, setDeliveryFilter] = useState("all");
  const [showSummary, setShowSummary] = useState(false);
  const [entryToDelete, setEntryToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Form States
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split('T')[0]);
  const [clientName, setClientName] = useState("");
  const [service, setService] = useState(Object.keys(catalogue)[0] || "");
  const [qty, setQty] = useState("1");
  const [price, setPrice] = useState("");
  const [balance, setBalance] = useState("0");
  const [expenses, setExpenses] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState("Transfer");
  const [deliveryMethod, setDeliveryMethod] = useState("Pick Up");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  // Stock Form States
  const [stockDate, setStockDate] = useState(new Date().toISOString().split('T')[0]);
  const [openingStock, setOpeningStock] = useState("");
  const [stockNote, setStockNote] = useState("");
  const [closingStock, setClosingStock] = useState("");
  const [stockLoading, setStockLoading] = useState(false);

  // Catalogue Form States
  const [catName, setCatName] = useState("");
  const [catCop, setCatCop] = useState("");
  const [catLoading, setCatLoading] = useState(false);
  const [catPin, setCatPin] = useState("");
  const [catUnlocked, setCatUnlocked] = useState(false);
  const [catError, setCatError] = useState("");
  const [selectedEntries, setSelectedEntries] = useState<Set<string>>(new Set());

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedEntries);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedEntries(newSet);
  };

  const uniqueClientNames = useMemo(() => {
    const names = new Set<string>();
    initialRows.forEach((e: any) => {
      if (e.client_name) names.add(e.client_name.trim());
    });
    return Array.from(names).sort();
  }, [initialRows]);

  const filteredEntries = useMemo(() => {
    return initialRows.filter((entry: any) => {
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
          ${entry.qty}
          ${entry.price}
          ${entry.balance || ''}
        `.toLowerCase();
        
        if (!searchString.includes(query)) return false;
      }
      return true;
    });
  }, [initialRows, searchQuery, paymentFilter, deliveryFilter, dateFilter]);

  const filteredStockLogs = useMemo(() => {
    return initialStockLogs.filter((entry: any) => {
      if (dateFilter) {
        const entryDate = (entry.date ? new Date(entry.date) : new Date(entry.created_at)).toISOString().split('T')[0];
        if (entryDate !== dateFilter) return false;
      }
      return true;
    });
  }, [initialStockLogs, dateFilter]);

  const totals = useMemo(() => {
    let revenue = 0;
    let cop = 0;
    let inlineExp = 0;
    
    filteredEntries.forEach((r: any) => {
      revenue += Number(r.price) || 0;
      inlineExp += Number(r.expenses) || 0;
      const unitCop = (catalogue[r.description] || { cop: 0 }).cop;
      cop += unitCop * (Number(r.qty) || 0);
    });

    return { revenue, cop, exp: inlineExp, inc: 0 };
  }, [filteredEntries, catalogue]);

  const grossProfit = totals.revenue - totals.cop;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!currentOrg) throw new Error("No organization selected");
      await apiFetch("/ledgers/publishing", {
        method: "POST",
        orgId: currentOrg.id,
        body: JSON.stringify({
          entryDate,
          clientName,
          description: service,
          qty: parseInt(qty, 10),
          price: parseFloat(price),
          balance: parseFloat(balance || "0"),
          expenses: parseFloat(expenses || "0"),
          paymentMethod,
          deliveryMethod,
          note,
        }),
      });
      
      setEntryDate(new Date().toISOString().split('T')[0]);
      setClientName("");
      setQty("1");
      setPrice("");
      setBalance("0");
      setExpenses("0");
      setPaymentMethod("Transfer");
      setDeliveryMethod("Pick Up");
      setNote("");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleStockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStockLoading(true);
    try {
      if (!currentOrg) throw new Error("No organization selected");
      await apiFetch("/inventory", {
        method: "POST",
        orgId: currentOrg.id,
        body: JSON.stringify({
          date: stockDate,
          opening_stock: openingStock,
          additional_notes: stockNote,
          closing_stock: closingStock,
        }),
      });
      alert("Stock log saved successfully!");
      setOpeningStock("");
      setStockNote("");
      setClosingStock("");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Failed to save stock log");
    } finally {
      setStockLoading(false);
    }
  };

  const unlockCatalogue = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatError("");
    try {
      const res = await apiFetch<{ valid: boolean }>("/catalogue/verify-pin", {
        method: "POST",
        body: JSON.stringify({ pin: catPin }),
      });
      if (res.valid) {
        setCatUnlocked(true);
      } else {
        setCatError("Incorrect PIN");
      }
    } catch {
      setCatError("Incorrect PIN");
    }
  };

  const handleCatalogueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName || !catCop) return;
    setCatLoading(true);
    try {
      if (!currentOrg) throw new Error("No organization selected");
      await apiFetch("/catalogue", {
        method: "PUT",
        orgId: currentOrg.id,
        body: JSON.stringify({
          services: [{ service_name: catName, cop_rate: parseFloat(catCop) }],
        }),
      });
      setCatalogue((prev: any) => ({ ...prev, [catName]: { cop: parseFloat(catCop) } }));
      setCatName("");
      setCatCop("");
      alert("Catalogue updated!");
      router.refresh();
    } catch (err: any) {
      alert("Failed to update catalogue");
    } finally {
      setCatLoading(false);
    }
  };

  const handleCatalogueDelete = async (name: string) => {
    if (!confirm(`Are you sure you want to delete ${name} from the catalogue?`)) return;
    try {
      if (!currentOrg) throw new Error("No organization selected");
      await apiFetch(`/catalogue/${encodeURIComponent(name)}`, {
        method: "DELETE",
        orgId: currentOrg.id,
      });
      setCatalogue((prev: any) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
      router.refresh();
    } catch (e) {
      alert("Failed to delete catalogue item");
    }
  };

  const inputClass = "block w-full rounded-lg border border-line-control bg-bg px-3 py-2 text-sm text-ink shadow-sm placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 transition-colors";
  const selectClass = "block w-full rounded-lg border border-line-control bg-bg px-3 py-2 text-sm text-ink shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 transition-colors appearance-none";
  const labelClass = "block text-xs font-medium text-muted mb-1.5";

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 relative">
      {/* Modals */}
      {showSummary && (
        <SummaryPanel 
          rows={initialRows} 
          copRows={initialRows.map((r: any) => ({
            amount: (catalogue[r.description]?.cop || 0) * Number(r.qty || 0),
            created_at: r.created_at,
            entry_date: r.entry_date
          }))} 
          stockLogs={initialStockLogs || []}
          onClose={() => setShowSummary(false)} 
          title={title}
        />
      )}

      {(entryToDelete) && (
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
                      if (entryToDelete) {
                        await apiFetch(`/ledgers/publishing/${entryToDelete}`, {
                          method: "DELETE",
                          orgId: currentOrg.id,
                        });
                      }
                      setEntryToDelete(null);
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
                      const rangeEntries = initialRows.filter((e: any) => {
                        const d = e.entry_date || e.created_at.split("T")[0];
                        return (!exportFrom || d >= exportFrom) && (!exportTo || d <= exportTo);
                      });
                      if (rangeEntries.length === 0) {
                        alert("No records found in this date range.");
                        return;
                      }
                      exportLedgerEntries("xlsx", title, rangeEntries);
                      setShowExportMenu(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-surface-subtle rounded-lg flex items-center gap-2 text-ink font-medium"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-success" />
                    Excel (.xlsx)
                  </button>
                  <button
                    onClick={() => {
                      const rangeEntries = initialRows.filter((e: any) => {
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
                      const rangeEntries = initialRows.filter((e: any) => {
                        const d = e.entry_date || e.created_at.split("T")[0];
                        return (!exportFrom || d >= exportFrom) && (!exportTo || d <= exportTo);
                      });
                      const rangeStockLogs = initialStockLogs.filter((s: any) => {
                        const d = s.date;
                        return (!exportFrom || d >= exportFrom) && (!exportTo || d <= exportTo);
                      });
                      if (rangeEntries.length === 0 && rangeStockLogs.length === 0) {
                        alert("No records found in this date range.");
                        return;
                      }
                      let rev = 0, cop = 0, exp = 0;
                      rangeEntries.forEach((r: any) => {
                        rev += Number(r.price || 0);
                        exp += Number(r.expenses || 0);
                        const unitCop = (catalogue[r.description] || { cop: 0 }).cop;
                        cop += unitCop * Number(r.qty || 1);
                      });
                      exportPublishingPDF({
                        filteredRows: rangeEntries,
                        catalogue,
                        title,
                        totalRevenue: rev,
                        totalCop: cop,
                        totalExpenses: exp,
                        stockLogs: rangeStockLogs,
                        filterDate: exportFrom === exportTo ? exportFrom : `${exportFrom} to ${exportTo}`,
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
        <StatCard label="Revenue" value={formatCurrency(totals.revenue)} />
        <StatCard label="Cost of production" value={formatCurrency(totals.cop)} />
        <StatCard label="Gross profit" value={formatCurrency(grossProfit)} />
        <StatCard label="Entries" value={String(filteredEntries.length)} deltaLabel="today" />
      </div>

      {/* Forms Section */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-8 items-start">
        {/* Ledger Entry Form (Spans 2 columns) */}
        <div className="xl:col-span-2">
          <form onSubmit={handleSubmit} className="bg-surface p-6 rounded-xl shadow-sm border border-line">
            <h3 className="text-base font-semibold text-ink mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-success-bg flex items-center justify-center">
                <FileText className="w-3.5 h-3.5 text-success" />
              </span>
              Add sales record
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
              <div>
                <label className={labelClass}>Date</label>
                <input type="date" required className={inputClass} value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
              </div>
              
              <div>
                <label className={labelClass}>Client Name</label>
                <input type="text" required list="publishing-clients" className={inputClass} value={clientName} onChange={(e) => setClientName(e.target.value)} />
                <datalist id="publishing-clients">
                  {uniqueClientNames.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </div>
              
              <div>
                <label className={labelClass}>Service</label>
                <select className={selectClass} value={service} onChange={(e) => setService(e.target.value)}>
                  {Object.keys(catalogue).map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:col-span-3">
                <div>
                  <label className={labelClass}>Qty</label>
                  <input type="number" min="1" required className={inputClass} value={qty} onChange={(e) => setQty(e.target.value)} />
                </div>
                <div>
                  <label className={labelClass}>Price (₦)</label>
                  <input type="number" step="0.01" min="0" required className={inputClass} value={price} onChange={(e) => setPrice(e.target.value)} />
                </div>
                <div>
                  <label className={labelClass}>COP rate / total</label>
                  <div className="flex items-center gap-2 rounded-lg border border-dashed border-line-control bg-bg px-3 py-2 text-sm">
                    <span className="text-muted tabular-nums">₦{catalogue[service]?.cop || 0}</span>
                    <span className="text-line-control">/</span>
                    <span className="font-semibold text-ink tabular-nums">{formatCurrency((catalogue[service]?.cop || 0) * (Number(qty) || 0))}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:col-span-3">
                <div>
                  <label className={labelClass}>Balance</label>
                  <input type="number" step="0.01" min="0" required className={inputClass} value={balance} onChange={(e) => setBalance(e.target.value)} />
                </div>
                <div>
                  <label className={labelClass}>Entry Expenses (₦)</label>
                  <input type="number" step="0.01" min="0" required className={inputClass} value={expenses} onChange={(e) => setExpenses(e.target.value)} />
                </div>
              </div>

              <div>
                <label className={labelClass}>Payment Method</label>
                <select className={selectClass} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  {["Transfer", "Cash", "POS", "Cheque", "Credit"].map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>

              <div>
                <label className={labelClass}>Delivery Method</label>
                <select className={selectClass} value={deliveryMethod} onChange={(e) => setDeliveryMethod(e.target.value)}>
                  {["Pick Up", "Dispatch", "Express Delivery", "Evening Delivery", "Walk-In"].map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>

              <div>
                <label className={labelClass}>Note (Optional)</label>
                <input type="text" className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
            </div>
            <div className="flex justify-end pt-2 border-t border-line mt-2">
              <button type="submit" disabled={loading} className="px-6 py-2.5 bg-primary text-white font-bold rounded-lg hover:bg-primary-hover shadow-sm">
                {loading ? "Saving..." : "+ Add Entry"}
              </button>
            </div>
          </form>
        </div>

        {/* Side Forms: Stock & Catalogue */}
        <div className="flex flex-col gap-6">
          <form onSubmit={handleStockSubmit} className="bg-surface p-5 rounded-xl shadow-sm border border-line">
            <h3 className="text-md font-semibold text-ink mb-3 border-b border-line pb-2 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-primary-tint flex items-center justify-center">
                <Package className="w-3.5 h-3.5 text-primary-text" />
              </span>
              Daily stock log
            </h3>
            <div className="flex flex-col gap-3">
              <div>
                <label className={labelClass}>Date</label>
                <input type="date" required className={inputClass} value={stockDate} onChange={(e) => setStockDate(e.target.value)} />
              </div>
              <div>
                <label className={labelClass}>Opening Stock</label>
                <input type="number" min="0" step="1" className={inputClass} value={openingStock} onChange={(e) => setOpeningStock(e.target.value)} />
              </div>
              <div>
                <label className={labelClass}>Additional Notes</label>
                <input type="text" className={inputClass} value={stockNote} onChange={(e) => setStockNote(e.target.value)} />
              </div>
              <div>
                <label className={labelClass}>Closing Stock</label>
                <input type="number" min="0" step="1" className={inputClass} value={closingStock} onChange={(e) => setClosingStock(e.target.value)} />
              </div>
              <button type="submit" disabled={stockLoading} className="w-full py-2 mt-1 bg-surface-subtle text-ink border border-line-control font-bold text-sm rounded-lg hover:bg-line">
                {stockLoading ? "Saving..." : "Save Stock"}
              </button>
            </div>
          </form>

          {isOwner && (
            <div className="bg-surface p-5 rounded-xl shadow-sm border border-line">
              <h3 className="text-md font-semibold text-ink mb-3 border-b border-line pb-2 flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-brand-yellow-bg flex items-center justify-center">
                  <Settings className="w-3.5 h-3.5 text-brand-yellow-text" />
                </span>
                Update catalogue
              </h3>
              {!catUnlocked ? (
                <form onSubmit={unlockCatalogue} className="flex flex-col gap-3">
                  <div>
                    <label className={labelClass}>Enter Admin PIN</label>
                    <input type="password" placeholder="••••" required className={`${inputClass} text-center font-mono tracking-[0.5em]`} value={catPin} onChange={(e) => { setCatPin(e.target.value); setCatError(""); }} />
                    {catError && <p className="text-danger text-xs mt-1">{catError}</p>}
                  </div>
                  <button type="submit" className="w-full py-2 bg-surface-subtle text-ink border border-line-control font-bold text-sm rounded-lg hover:bg-line">Unlock</button>
                </form>
              ) : (
                <>
                  <form onSubmit={handleCatalogueSubmit} className="flex flex-col gap-3">
                    <div>
                      <label className={labelClass}>Service Name</label>
                      <input type="text" placeholder="e.g. Printing" required className={inputClass} value={catName} onChange={(e) => setCatName(e.target.value)} />
                    </div>
                    <div>
                      <label className={labelClass}>Unit COP (₦)</label>
                      <input type="number" step="0.01" min="0" required className={inputClass} value={catCop} onChange={(e) => setCatCop(e.target.value)} />
                    </div>
                    <button type="submit" disabled={catLoading} className="w-full py-2 mt-1 bg-brand-yellow text-on-brand-yellow font-bold text-sm rounded-lg hover:brightness-95">
                      {catLoading ? "Saving..." : "Add / Update"}
                    </button>
                  </form>
                  <div className="mt-4 pt-4 border-t border-line max-h-48 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-surface">
                        <tr className="text-muted uppercase">
                          <th className="pb-2">Service</th>
                          <th className="pb-2 text-right">COP</th>
                          <th className="pb-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {Object.entries(catalogue).map(([name, data]: any) => (
                          <tr key={name} className="hover:bg-surface-subtle/60">
                            <td className="py-2 text-ink">{name}</td>
                            <td className="py-2 text-right text-ink font-bold">₦{data.cop}</td>
                            <td className="py-2 text-right">
                              <button onClick={() => handleCatalogueDelete(name)} className="text-danger hover:underline">Delete</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-surface p-4 rounded-xl shadow-sm border border-line mb-6 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="w-full md:w-1/3 relative">
          <Search className="w-4 h-4 absolute left-3 top-3 text-muted" />
          <input type="text" placeholder="Search all fields..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className={`${inputClass} !pl-10`} />
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)} className={selectClass}>
            <option value="all">All Payments</option>
            {["Transfer", "Cash", "POS", "Cheque", "Credit"].map(o => <option key={o} value={o}>{o}</option>)}
          </select>
          <select value={deliveryFilter} onChange={(e) => setDeliveryFilter(e.target.value)} className={selectClass}>
            <option value="all">All Deliveries</option>
            {["Pick Up", "Dispatch", "Express Delivery", "Evening Delivery", "Walk-In"].map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      </div>

      {/* Sales Table */}
      <div className="bg-surface rounded-xl shadow-sm border border-line overflow-hidden mb-8">
        <div className="bg-surface-subtle px-4 py-3.5 border-b border-line flex justify-between items-center">
          <h3 className="font-bold text-ink text-xs">Sales records</h3>
          {selectedEntries.size > 0 && (
            <button onClick={() => {
              const rowsToPrint = filteredEntries.filter((e: any) => selectedEntries.has(e.id));
              generateReceipt(rowsToPrint, title, true, { name: currentOrg?.name, logoUrl: currentOrg?.logo_url }); 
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
                    if (e.target.checked) setSelectedEntries(new Set(filteredEntries.map((e: any) => e.id)));
                    else setSelectedEntries(new Set());
                  }} checked={selectedEntries.size === filteredEntries.length && filteredEntries.length > 0} className="rounded text-primary focus:ring-primary" />
                </th>
                <th className="px-4 py-3.5 text-left text-xs font-medium text-muted">Date</th>
                <th className="px-4 py-3.5 text-left text-xs font-medium text-muted">Client Name</th>
                <th className="px-4 py-3.5 text-left text-xs font-medium text-muted">Service</th>
                <th className="px-4 py-3.5 text-right text-xs font-medium text-muted">Qty</th>
                <th className="px-4 py-3.5 text-right text-xs font-medium text-muted">Price</th>
                <th className="px-4 py-3.5 text-right text-xs font-medium text-muted">COP</th>
                <th className="px-4 py-3.5 text-center text-xs font-medium text-muted">Payment</th>
                <th className="px-4 py-3.5 text-center text-xs font-medium text-muted">Delivery</th>
                <th className="px-4 py-3.5 text-right text-xs font-medium text-muted">Balance</th>
                <th className="px-4 py-3.5 text-right text-xs font-medium text-muted">Expenses</th>
                <th className="px-4 py-3.5 text-left text-xs font-medium text-muted">Note</th>
                <th className="px-4 py-3.5 text-center text-xs font-medium text-muted">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-surface divide-y divide-line">
              {filteredEntries.length > 0 ? (
                filteredEntries.map((entry: any) => {
                  const unitCop = (catalogue[entry.description] || { cop: 0 }).cop;
                  const totalCop = unitCop * (Number(entry.qty) || 0);

                  return (
                    <tr key={entry.id} className={`group hover:bg-surface-subtle/60 transition-colors ${selectedEntries.has(entry.id) ? 'bg-primary-tint/50' : ''}`}>
                      <td className="px-4 py-3.5">
                        <input type="checkbox" checked={selectedEntries.has(entry.id)} onChange={() => toggleSelection(entry.id)} className="rounded text-primary focus:ring-primary" />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm text-muted">
                        <span className="font-bold text-ink block">
                          {entry.entry_date ? new Date(entry.entry_date).toLocaleDateString() : new Date(entry.created_at).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-sm font-medium text-ink">{entry.client_name}</td>
                      <td className="px-4 py-3.5 text-sm text-muted max-w-[150px] truncate">{entry.description}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm text-right text-ink">{entry.qty}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm text-right font-bold text-ink tabular-nums">{formatCurrency(Number(entry.price))}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm text-right font-bold text-ink tabular-nums">{formatCurrency(totalCop)}</td>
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
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm text-center" style={{textTransform: 'capitalize'}}>{entry.delivery_method}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm text-right text-ink tabular-nums">{formatCurrency(Number(entry.balance || 0))}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm text-right font-bold text-ink tabular-nums">{formatCurrency(Number(entry.expenses || 0))}</td>
                      <td className="px-4 py-3.5 text-sm text-muted max-w-[150px] truncate" title={entry.note}>
                        {entry.note || '-'}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-sm">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => generateReceipt(entry, title, false, { name: currentOrg?.name, logoUrl: currentOrg?.logo_url })} className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-surface-subtle transition-colors" title="Generate receipt">
                            <Receipt className="w-4 h-4" />
                          </button>
                          {isOwner && (
                            <button onClick={() => setEntryToDelete(entry.id)} className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-danger-bg transition-colors" title="Delete entry">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={13} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <FileText className="w-8 h-8 text-muted" />
                      <p className="text-sm font-medium text-muted">No records found</p>
                      <p className="text-xs text-muted">Try adjusting your filters or add a new entry above</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>



    </div>
  );
}

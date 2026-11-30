/**
 * Universal Data Export Utilities for CSV and Microsoft Excel (.xlsx)
 */

/**
 * Downloads a CSV file with proper UTF-8 BOM encoding for Excel compatibility (preserves ₦ symbol).
 */
export function downloadCSV(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const sanitizeCell = (cell: any) => {
    if (cell == null) return '""';
    const str = String(cell).replace(/"/g, '""');
    return `"${str}"`;
  };

  const csvRows = [
    headers.map(sanitizeCell).join(","),
    ...rows.map((row) => row.map(sanitizeCell).join(",")),
  ];

  // \uFEFF is UTF-8 Byte Order Mark (BOM) so Excel respects UTF-8 (₦, accents, etc.)
  const blob = new Blob(["\uFEFF" + csvRows.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  triggerBrowserDownload(blob, filename.endsWith(".csv") ? filename : `${filename}.csv`);
}

/**
 * Downloads an Excel (.xlsx) workbook with one or multiple worksheets.
 */
export async function downloadExcel(filename: string, sheets: { sheetName: string; headers: string[]; rows: (string | number | null | undefined)[][] }[]) {
  const XLSX = await import("xlsx");
  const workbook = XLSX.utils.book_new();

  sheets.forEach(({ sheetName, headers, rows }) => {
    const sheetData = [headers, ...rows];
    const worksheet = XLSX.utils.aoa_to_sheet(sheetData);

    // Auto-fit column widths reasonably
    const colWidths = headers.map((h, i) => {
      let maxLen = h.length;
      rows.forEach((r) => {
        const cellVal = String(r[i] ?? "");
        if (cellVal.length > maxLen) maxLen = Math.min(cellVal.length, 40);
      });
      return { wch: Math.max(maxLen + 3, 12) };
    });
    worksheet["!cols"] = colWidths;

    // Excel worksheet names cannot exceed 31 chars
    const safeSheetName = sheetName.replace(/[:\\/?*[\]]/g, "_").slice(0, 31);
    XLSX.utils.book_append_sheet(workbook, worksheet, safeSheetName);
  });

  const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  triggerBrowserDownload(blob, filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`);
}

function triggerBrowserDownload(blob: Blob, fullFilename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", fullFilename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ── DOMAIN SPECIFIC EXPORTERS ────────────────────────────────────────────────

export function exportLedgerEntries(
  format: "csv" | "xlsx",
  title: string,
  entries: any[],
  copEntries: any[] = []
) {
  const headers = [
    "Date",
    "Client Name",
    "Description / Item",
    "Quantity",
    "Unit Price (₦)",
    "Total Price (₦)",
    "Balance Owed (₦)",
    "Payment Method",
    "Delivery Method",
    "Expenses (₦)",
    "Notes",
  ];

  const rows = entries.map((e) => [
    e.entry_date || (e.created_at ? e.created_at.split("T")[0] : ""),
    e.client_name || "",
    e.description || "",
    Number(e.qty || 1),
    Number(e.price || 0),
    Number(e.price || 0),
    Number(e.balance || 0),
    e.payment_method || "",
    e.delivery_method || "",
    Number(e.expenses || 0),
    e.note || "",
  ]);

  const cleanTitle = title.replace(/\s+/g, "_");
  const filename = `${cleanTitle}_${new Date().toISOString().split("T")[0]}`;

  if (format === "csv") {
    downloadCSV(filename, headers, rows);
  } else {
    const sheets = [
      { sheetName: "Sales Ledger", headers, rows },
    ];

    if (copEntries && copEntries.length > 0) {
      const copHeaders = ["Date", "Item", "Amount (₦)", "Notes"];
      const copRows = copEntries.map((c) => [
        c.entry_date || "",
        c.item || "",
        Number(c.amount || 0),
        c.note || "",
      ]);
      sheets.push({ sheetName: "Cost of Production", headers: copHeaders, rows: copRows });
    }

    downloadExcel(filename, sheets);
  }
}

export function exportUnpaidBalances(
  format: "csv" | "xlsx",
  entries: any[]
) {
  const headers = [
    "Date",
    "Client Name",
    "Ledger",
    "Description",
    "Quantity",
    "Price (₦)",
    "Balance Owed (₦)",
    "Payment Method",
    "Days Overdue",
    "Notes",
  ];

  const rows = entries.map((e) => [
    e.entry_date || (e.created_at ? e.created_at.split("T")[0] : ""),
    e.client_name || "",
    e.ledgerTitle || e.ledger || "",
    e.description || "",
    Number(e.qty || 1),
    Number(e.price || 0),
    Number(e.balance || 0),
    e.payment_method || "",
    e.daysOld ?? 0,
    e.note || "",
  ]);

  const filename = `Unpaid_Balances_${new Date().toISOString().split("T")[0]}`;

  if (format === "csv") {
    downloadCSV(filename, headers, rows);
  } else {
    downloadExcel(filename, [
      { sheetName: "Unpaid Balances", headers, rows },
    ]);
  }
}

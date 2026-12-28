export interface AuditLogItem {
  id: string;
  organization_id: string;
  user_id: string | null;
  user_email: string | null;
  user_role: string | null;
  action: "CREATE" | "UPDATE" | "DELETE";
  entity_type: string;
  entity_id: string;
  entity_title: string | null;
  snapshot: any;
  created_at: string;
}

export interface UnpaidEntry {
  id: string;
  ledger: "publishing_ledger" | "digital_prints_ledger";
  ledgerTitle: string;
  entry_date: string | null;
  client_name: string;
  description: string;
  qty: number;
  price: number;
  balance: number;
  payment_method: string | null;
  delivery_method: string | null;
  note: string | null;
  created_at: string;
  daysOld: number;
}

export interface ClientDebtSummary {
  client_name: string;
  total_balance: number;
  total_orders: number;
  oldest_entry_date: string | null;
  entries: UnpaidEntry[];
}

export interface UnpaidBalanceData {
  entries: UnpaidEntry[];
  clientGroups: ClientDebtSummary[];
  totalOutstanding: number;
  totalDebtors: number;
  aging: {
    under30Days: number;
    days30to60: number;
    over60Days: number;
  };
}

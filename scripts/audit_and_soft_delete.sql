-- =============================================================
-- Kounta — Audit Logs & Soft Deletes Migration
-- Run this in the Supabase SQL Editor ONCE
-- =============================================================

-- 0. Ensure helper function exists (idempotent)
CREATE OR REPLACE FUNCTION get_my_role(org_id uuid)
RETURNS text AS $$
  SELECT role FROM memberships
  WHERE user_id = auth.uid()
    AND organization_id = org_id
    AND status = 'active'
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- 1. Add soft delete columns to operational tables
ALTER TABLE publishing_ledger 
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid REFERENCES auth.users(id);

ALTER TABLE digital_prints_ledger 
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid REFERENCES auth.users(id);

ALTER TABLE digital_prints_cop 
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid REFERENCES auth.users(id);

ALTER TABLE company_expenses 
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid REFERENCES auth.users(id);

ALTER TABLE company_income 
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid REFERENCES auth.users(id);

ALTER TABLE inventory_record 
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid REFERENCES auth.users(id);

ALTER TABLE publishing_catalogue 
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid REFERENCES auth.users(id);

-- 2. Create audit_logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id),
  user_email text,
  user_role text,
  action text NOT NULL, -- 'CREATE' | 'UPDATE' | 'DELETE'
  entity_type text NOT NULL, -- 'publishing_ledger' | 'digital_prints_ledger' | 'company_expenses' | etc.
  entity_id text NOT NULL,
  entity_title text, -- Human readable title (e.g. client name, description, amount)
  snapshot jsonb, -- Full state for audit trail
  created_at timestamptz DEFAULT now()
);

-- 3. RLS for audit_logs
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "members_view_audit_logs" ON audit_logs;
CREATE POLICY "members_view_audit_logs" ON audit_logs
  FOR SELECT USING (get_my_role(organization_id) IS NOT NULL);

DROP POLICY IF EXISTS "authenticated_insert_audit_logs" ON audit_logs;
CREATE POLICY "authenticated_insert_audit_logs" ON audit_logs
  FOR INSERT WITH CHECK (get_my_role(organization_id) IS NOT NULL);

DROP POLICY IF EXISTS "service_role_all_audit_logs" ON audit_logs;
CREATE POLICY "service_role_all_audit_logs" ON audit_logs
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Index for fast retrieval ordered by date
CREATE INDEX IF NOT EXISTS idx_audit_logs_org_created ON audit_logs(organization_id, created_at DESC);

-- =============================================================
-- Fix: Update memberships_role_check to allow 'owner' and 'staff'
-- (the original constraint likely only allowed 'owner'/'admin' or similar)
-- Run in Supabase SQL Editor.
-- =============================================================

-- Step 1: Drop the existing check constraint
ALTER TABLE memberships DROP CONSTRAINT IF EXISTS memberships_role_check;

-- Step 2: Add the correct constraint matching the app's role values
ALTER TABLE memberships ADD CONSTRAINT memberships_role_check
  CHECK (role IN ('owner', 'staff'));

-- Done — no schema cache reload needed (constraints don't affect PostgREST cache)

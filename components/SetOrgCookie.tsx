"use client";

import { useEffect } from "react";

/**
 * Persists the newly joined organization in browser storage/cookies after accepting an invite.
 */
export default function SetOrgCookie({ orgId }: { orgId: string }) {
  useEffect(() => {
    if (!orgId) return;
    localStorage.setItem("current_org_id", orgId);
    document.cookie = `current_org_id=${orgId}; path=/; max-age=31536000; SameSite=Lax`;
  }, [orgId]);

  return null;
}

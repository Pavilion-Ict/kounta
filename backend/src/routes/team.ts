import { Router } from "express";
import {
  acceptInvitation,
  getPendingInvitations,
  getTeamMembers,
  inviteTeamMember,
  removeTeamMember,
  resendInviteLink,
  revokeInvitation,
} from "../controllers/teamController";
import { authenticateToken } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { attachOrgContext, requireRole } from "../middleware/orgContext";

const router = Router();

// Public invitation link resend (used when an invitee's magic link expired)
router.post("/invitations/resend", asyncHandler(resendInviteLink));

// Authenticated accept-invite (no existing org membership required yet)
router.post("/invitations/accept", authenticateToken, asyncHandler(acceptInvitation));

// Org-scoped team & invitation management
router.get("/team/members", authenticateToken, attachOrgContext, asyncHandler(getTeamMembers));
router.delete(
  "/team/members/:id",
  authenticateToken,
  attachOrgContext,
  requireRole(["owner"]),
  asyncHandler(removeTeamMember)
);

router.get(
  "/team/invitations",
  authenticateToken,
  attachOrgContext,
  asyncHandler(getPendingInvitations)
);
router.post(
  "/team/invitations",
  authenticateToken,
  attachOrgContext,
  requireRole(["owner"]),
  asyncHandler(inviteTeamMember)
);
router.delete(
  "/team/invitations/:id",
  authenticateToken,
  attachOrgContext,
  requireRole(["owner"]),
  asyncHandler(revokeInvitation)
);

export default router;

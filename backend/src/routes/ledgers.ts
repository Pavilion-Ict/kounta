import { Router } from "express";
import {
  createDigitalPrintsCop,
  createLedgerEntry,
  deleteDigitalPrintsCop,
  deleteLedgerEntry,
  listDigitalPrintsCop,
  listLedgerEntries,
  updateLedgerEntry,
} from "../controllers/ledgerController";
import { authenticateToken } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { attachOrgContext, requireRole } from "../middleware/orgContext";

const router = Router();
const orgGuard = [authenticateToken, attachOrgContext];

// COP routes for digital prints
router.get("/cop/digital-prints", ...orgGuard, asyncHandler(listDigitalPrintsCop));
router.post("/cop/digital-prints", ...orgGuard, asyncHandler(createDigitalPrintsCop));
router.delete(
  "/cop/digital-prints/:id",
  ...orgGuard,
  requireRole(["owner"]),
  asyncHandler(deleteDigitalPrintsCop)
);

// Ledger CRUD (:ledgerType is 'publishing' or 'digital-prints')
router.get("/ledgers/:ledgerType", ...orgGuard, asyncHandler(listLedgerEntries));
router.post("/ledgers/:ledgerType", ...orgGuard, asyncHandler(createLedgerEntry));
router.put(
  "/ledgers/:ledgerType/:id",
  ...orgGuard,
  requireRole(["owner"]),
  asyncHandler(updateLedgerEntry)
);
router.delete(
  "/ledgers/:ledgerType/:id",
  ...orgGuard,
  requireRole(["owner"]),
  asyncHandler(deleteLedgerEntry)
);

export default router;

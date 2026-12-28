import { Router } from "express";
import accountRoutes from "./account";
import auditRoutes from "./audit";
import authRoutes from "./auth";
import catalogueRoutes from "./catalogue";
import dashboardRoutes from "./dashboard";
import financeRoutes from "./finance";
import healthRoutes from "./health";
import inventoryRoutes from "./inventory";
import ledgerRoutes from "./ledgers";
import organizationRoutes from "./organizations";
import teamRoutes from "./team";
import unpaidBalanceRoutes from "./unpaidBalances";
import waitlistRoutes from "./waitlist";

const router = Router();

router.use(healthRoutes);
router.use("/auth", authRoutes);
router.use("/finance", financeRoutes);
router.use("/catalogue", catalogueRoutes);
router.use("/inventory", inventoryRoutes);
router.use(ledgerRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/unpaid-balances", unpaidBalanceRoutes);
router.use("/audit-logs", auditRoutes);
router.use("/organizations", organizationRoutes);
router.use(teamRoutes);
router.use("/account", accountRoutes);
router.use("/waitlist", waitlistRoutes);

export default router;

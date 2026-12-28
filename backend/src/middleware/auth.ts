import { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma";
import { verifyAuthToken } from "../services/authService";

export type OrgRole = "owner" | "staff";

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName?: string;
}

export interface OrgContext {
  orgId: string;
  role: OrgRole;
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
  orgContext?: OrgContext;
}

/**
 * Verifies the Bearer JWT issued by Kounta Express Auth and attaches `req.user`.
 */
export async function authenticateToken(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({ error: "Missing or invalid authorization header" });
      return;
    }

    const token = authHeader.slice("Bearer ".length).trim();
    if (!token) {
      res.status(401).json({ error: "Missing bearer token" });
      return;
    }

    let claims;
    try {
      claims = verifyAuthToken(token);
    } catch {
      res.status(401).json({ error: "Invalid or expired session" });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: claims.sub },
      select: { id: true, email: true, fullName: true },
    });

    if (!user) {
      res.status(401).json({ error: "User account no longer exists" });
      return;
    }

    req.user = {
      id: user.id,
      email: user.email,
      fullName: user.fullName ?? undefined,
    };

    next();
  } catch (err) {
    next(err);
  }
}

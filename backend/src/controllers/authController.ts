import { Request, Response } from "express";
import { z } from "zod";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { AuthRequest } from "../middleware/auth";
import { HttpError } from "../middleware/errorHandler";
import {
  generateOpaqueToken,
  hashPassword,
  hashToken,
  sanitizeRedirectPath,
  signAuthToken,
  signOAuthState,
  verifyOAuthState,
  verifyPassword,
} from "../services/authService";
import { sendPasswordResetEmail } from "../services/emailService";

const signupSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required."),
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

const magicLinkSchema = z.object({
  token: z.string().min(1, "Magic link token is required."),
});

export async function signup(req: Request, res: Response): Promise<void> {
  const parsed = signupSchema.parse(req.body);
  const cleanEmail = parsed.email.toLowerCase();

  const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (existing) {
    throw new HttpError(409, "An account with this email already exists.");
  }

  const passwordHash = await hashPassword(parsed.password);
  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email: cleanEmail,
        passwordHash,
        fullName: parsed.fullName,
      },
    });
    await tx.profile.create({
      data: { id: created.id, fullName: parsed.fullName },
    });
    return created;
  });

  const token = signAuthToken(user);
  res.status(201).json({
    token,
    user: { id: user.id, email: user.email, fullName: user.fullName },
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const parsed = loginSchema.parse(req.body);
  const cleanEmail = parsed.email.toLowerCase();

  const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (!user || !user.passwordHash) {
    throw new HttpError(401, "Invalid login credentials");
  }

  const valid = await verifyPassword(parsed.password, user.passwordHash);
  if (!valid) {
    throw new HttpError(401, "Invalid login credentials");
  }

  const token = signAuthToken(user);
  res.json({
    token,
    user: { id: user.id, email: user.email, fullName: user.fullName },
  });
}

export async function getMe(req: AuthRequest, res: Response): Promise<void> {
  res.json({ user: req.user });
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const { email } = forgotPasswordSchema.parse(req.body);
  const cleanEmail = email.toLowerCase();

  const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (!user) {
    res.json({
      success: true,
      message: "If an account exists for that email, we've sent a password reset link.",
    });
    return;
  }

  const { rawToken, tokenHash } = generateOpaqueToken();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await prisma.authToken.create({
    data: {
      userId: user.id,
      email: cleanEmail,
      type: "reset_password",
      tokenHash,
      expiresAt,
    },
  });

  const resetUrl = `${env.APP_URL}/reset-password?token=${encodeURIComponent(rawToken)}`;

  try {
    await sendPasswordResetEmail({ to: cleanEmail, resetUrl });
  } catch (err) {
    console.error("Failed to send password reset email:", err);
  }

  res.json({
    success: true,
    message: "If an account exists for that email, we've sent a password reset link.",
  });
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const { token, password } = resetPasswordSchema.parse(req.body);
  const tokenHash = hashToken(token);

  const authToken = await prisma.authToken.findUnique({ where: { tokenHash } });
  if (
    !authToken ||
    authToken.type !== "reset_password" ||
    authToken.usedAt ||
    authToken.expiresAt < new Date()
  ) {
    throw new HttpError(400, "Password reset link is invalid or has expired.");
  }

  const passwordHash = await hashPassword(password);

  await prisma.$transaction(async (tx) => {
    if (authToken.userId) {
      await tx.user.update({
        where: { id: authToken.userId },
        data: { passwordHash },
      });
    } else {
      await tx.user.update({
        where: { email: authToken.email },
        data: { passwordHash },
      });
    }

    await tx.authToken.update({
      where: { id: authToken.id },
      data: { usedAt: new Date() },
    });
  });

  res.json({ success: true, message: "Password has been reset. You can now sign in." });
}

export async function verifyMagicLink(req: Request, res: Response): Promise<void> {
  const { token } = magicLinkSchema.parse(req.body);
  const tokenHash = hashToken(token);

  const authToken = await prisma.authToken.findUnique({ where: { tokenHash } });
  if (
    !authToken ||
    authToken.type !== "magic_invite" ||
    authToken.usedAt ||
    authToken.expiresAt < new Date()
  ) {
    throw new HttpError(401, "Sign-in link is invalid or has expired.");
  }

  const user = await prisma.$transaction(async (tx) => {
    await tx.authToken.update({
      where: { id: authToken.id },
      data: { usedAt: new Date() },
    });

    let existing = await tx.user.findUnique({ where: { email: authToken.email } });
    if (!existing) {
      const defaultName = authToken.email.split("@")[0] || "Team Member";
      existing = await tx.user.create({
        data: {
          email: authToken.email,
          fullName: defaultName,
        },
      });
      await tx.profile.upsert({
        where: { id: existing.id },
        update: { fullName: defaultName },
        create: { id: existing.id, fullName: defaultName },
      });
    }
    return existing;
  });

  const jwtToken = signAuthToken(user);
  res.json({
    token: jwtToken,
    user: { id: user.id, email: user.email, fullName: user.fullName },
  });
}

export async function googleAuthRedirect(req: Request, res: Response): Promise<void> {
  const nextPath = sanitizeRedirectPath(
    typeof req.query.next === "string" ? req.query.next : "/"
  );

  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    res.redirect(
      `${env.APP_URL}/login?error=${encodeURIComponent("Google OAuth is not configured on the server.")}`
    );
    return;
  }

  const redirectUri = `${env.BACKEND_URL}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "select_account",
    state: signOAuthState(nextPath),
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}

export async function googleAuthCallback(req: Request, res: Response): Promise<void> {
  const code = typeof req.query.code === "string" ? req.query.code : null;
  const state = typeof req.query.state === "string" ? req.query.state : "";

  if (!code || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    res.redirect(`${env.APP_URL}/login?error=Google+authentication+failed`);
    return;
  }

  let nextPath = "/";
  try {
    nextPath = verifyOAuthState(state);
  } catch {
    res.redirect(`${env.APP_URL}/login?error=Invalid+OAuth+state`);
    return;
  }

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${env.BACKEND_URL}/api/auth/google/callback`,
      grant_type: "authorization_code",
    }),
  });

  if (!tokenRes.ok) {
    res.redirect(`${env.APP_URL}/login?error=Failed+to+exchange+Google+code`);
    return;
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    res.redirect(`${env.APP_URL}/login?error=Missing+Google+access+token`);
    return;
  }

  const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  if (!userInfoRes.ok) {
    res.redirect(`${env.APP_URL}/login?error=Failed+to+fetch+Google+profile`);
    return;
  }

  const profile = (await userInfoRes.json()) as {
    sub?: string;
    email?: string;
    name?: string;
  };
  if (!profile.sub || !profile.email) {
    res.redirect(`${env.APP_URL}/login?error=Incomplete+Google+account+profile`);
    return;
  }

  const cleanEmail = profile.email.toLowerCase();
  const displayName = profile.name || cleanEmail.split("@")[0];

  const user = await prisma.$transaction(async (tx) => {
    let existing = await tx.user.findFirst({
      where: { OR: [{ googleId: profile.sub }, { email: cleanEmail }] },
    });

    if (existing) {
      existing = await tx.user.update({
        where: { id: existing.id },
        data: {
          googleId: profile.sub,
          fullName: existing.fullName || displayName,
        },
      });
    } else {
      existing = await tx.user.create({
        data: {
          email: cleanEmail,
          googleId: profile.sub,
          fullName: displayName,
        },
      });
    }

    await tx.profile.upsert({
      where: { id: existing.id },
      update: { fullName: existing.fullName || displayName },
      create: { id: existing.id, fullName: existing.fullName || displayName },
    });

    return existing;
  });

  const jwtToken = signAuthToken(user);
  res.redirect(
    `${env.APP_URL}/auth/callback?token=${encodeURIComponent(jwtToken)}&next=${encodeURIComponent(nextPath)}`
  );
}

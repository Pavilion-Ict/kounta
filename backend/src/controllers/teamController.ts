import crypto from "crypto";
import { Request, Response } from "express";
import { z } from "zod";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { AuthRequest } from "../middleware/auth";
import { HttpError } from "../middleware/errorHandler";
import { generateOpaqueToken } from "../services/authService";
import { sendInviteEmail } from "../services/emailService";

const inviteMemberSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  role: z.enum(["owner", "staff"]),
});

const tokenBodySchema = z.object({
  token: z.string().uuid("Invalid invite token."),
});

const uuidSchema = z.string().uuid();

async function createMagicInviteUrl(email: string, inviteToken: string): Promise<string> {
  const { rawToken, tokenHash } = generateOpaqueToken();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await prisma.authToken.create({
    data: {
      email: email.toLowerCase(),
      type: "magic_invite",
      tokenHash,
      expiresAt,
    },
  });

  const acceptInvitePath = `/auth/accept-invite?token=${inviteToken}`;
  return (
    `${env.APP_URL}/auth/callback` +
    `?magic_token=${encodeURIComponent(rawToken)}` +
    `&next=${encodeURIComponent(acceptInvitePath)}`
  );
}

export async function getTeamMembers(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;

  const memberships = await prisma.membership.findMany({
    where: { organizationId: orgId, status: "active" },
    include: {
      user: { select: { id: true, email: true, fullName: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const members = memberships.map((m) => ({
    id: m.id,
    user_id: m.userId,
    role: m.role as "owner" | "staff",
    status: m.status,
    created_at: m.createdAt ? m.createdAt.toISOString() : null,
    name: m.user.fullName || m.user.email.split("@")[0] || "User",
    email: m.user.email || "—",
  }));

  res.json({ data: members });
}

export async function removeTeamMember(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const membershipId = uuidSchema.parse(req.params.id);

  const targetMember = await prisma.membership.findFirst({
    where: { id: membershipId, organizationId: orgId },
    select: { id: true, userId: true },
  });

  if (!targetMember) {
    throw new HttpError(404, "Member not found in this organization.");
  }

  if (targetMember.userId === req.user!.id) {
    throw new HttpError(400, "You cannot remove yourself from the organization.");
  }

  await prisma.membership.update({
    where: { id: membershipId },
    data: { status: "inactive" },
  });

  res.json({ success: true });
}

export async function getPendingInvitations(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;

  const invitations = await prisma.invitation.findMany({
    where: { orgId, acceptedAt: null },
    orderBy: { createdAt: "desc" },
  });

  res.json({
    data: invitations.map((inv) => ({
      id: inv.id,
      email: inv.email,
      role: inv.role,
      token: inv.token,
      created_at: inv.createdAt ? inv.createdAt.toISOString() : null,
    })),
  });
}

export async function inviteTeamMember(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const parsed = inviteMemberSchema.parse(req.body);
  const cleanEmail = parsed.email.toLowerCase();

  const existingMember = await prisma.membership.findFirst({
    where: {
      organizationId: orgId,
      status: "active",
      user: { email: cleanEmail },
    },
  });

  if (existingMember) {
    throw new HttpError(409, "This user is already an active member of this organization.");
  }

  await prisma.invitation.deleteMany({
    where: { orgId, email: cleanEmail, acceptedAt: null },
  });

  const token = crypto.randomUUID();
  await prisma.invitation.create({
    data: {
      orgId,
      email: cleanEmail,
      role: parsed.role,
      token,
      invitedBy: req.user!.id,
    },
  });

  const org = await prisma.organization.findUnique({
    where: { id: orgId },
    select: { name: true },
  });

  const orgName = org?.name || "your organization";
  const inviterName = req.user!.fullName || req.user!.email || "A team admin";
  const inviteUrl = await createMagicInviteUrl(cleanEmail, token);

  try {
    await sendInviteEmail({
      to: cleanEmail,
      inviterName,
      orgName,
      role: parsed.role,
      inviteUrl,
    });
  } catch (emailErr) {
    console.error("Nodemailer error:", emailErr);
    res.status(201).json({
      success: true,
      warning:
        "Invitation created, but failed to send email. Ensure SMTP environment variables are configured.",
      inviteUrl,
    });
    return;
  }

  res.status(201).json({ success: true });
}

export async function revokeInvitation(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const invitationId = uuidSchema.parse(req.params.id);

  const deleted = await prisma.invitation.deleteMany({
    where: { id: invitationId, orgId },
  });

  if (deleted.count === 0) {
    throw new HttpError(404, "Invitation not found.");
  }

  res.json({ success: true });
}

export async function acceptInvitation(req: AuthRequest, res: Response): Promise<void> {
  const { token } = tokenBodySchema.parse(req.body);
  const user = req.user!;

  const invitation = await prisma.invitation.findFirst({
    where: { token },
    include: {
      organization: { select: { id: true, name: true, slug: true, logoUrl: true } },
    },
  });

  if (!invitation) {
    throw new HttpError(404, "Invitation not found or expired.");
  }

  if (invitation.acceptedAt) {
    throw new HttpError(409, "Invitation already accepted.");
  }

  const fullName = user.fullName || user.email.split("@")[0] || "Team Member";

  await prisma.$transaction(async (tx) => {
    await tx.profile.upsert({
      where: { id: user.id },
      update: { fullName },
      create: { id: user.id, fullName },
    });

    const existingMembership = await tx.membership.findFirst({
      where: { organizationId: invitation.orgId, userId: user.id },
    });

    if (existingMembership) {
      if (existingMembership.role !== "owner") {
        await tx.membership.update({
          where: { id: existingMembership.id },
          data: { role: invitation.role, status: "active" },
        });
      }
    } else {
      await tx.membership.create({
        data: {
          organizationId: invitation.orgId,
          userId: user.id,
          role: invitation.role,
          status: "active",
        },
      });
    }

    await tx.invitation.update({
      where: { id: invitation.id },
      data: { acceptedAt: new Date() },
    });
  });

  res.json({
    success: true,
    organization: {
      id: invitation.organization.id,
      name: invitation.organization.name,
      slug: invitation.organization.slug,
      logo_url: invitation.organization.logoUrl,
    },
    role: invitation.role,
  });
}

export async function resendInviteLink(req: Request, res: Response): Promise<void> {
  const { token } = tokenBodySchema.parse(req.body);

  const invitation = await prisma.invitation.findFirst({
    where: { token, acceptedAt: null },
    include: { organization: { select: { id: true, name: true } } },
  });

  if (!invitation) {
    throw new HttpError(
      404,
      "Invitation not found or already accepted. Ask the owner to re-invite you."
    );
  }

  const inviteUrl = await createMagicInviteUrl(invitation.email, token);

  await sendInviteEmail({
    to: invitation.email,
    inviterName: "Kounta",
    orgName: invitation.organization.name || "your organization",
    role: invitation.role,
    inviteUrl,
  });

  res.json({ success: true });
}

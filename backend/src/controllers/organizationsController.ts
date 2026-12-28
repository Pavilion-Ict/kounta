import { Response } from "express";
import fs from "fs/promises";
import path from "path";
import { z } from "zod";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { AuthRequest } from "../middleware/auth";
import { HttpError } from "../middleware/errorHandler";

const createOrgSchema = z.object({
  companyName: z.string().trim().min(1, "Company name is required."),
});

const updateOrgNameSchema = z.object({
  name: z.string().trim().min(1, "Business name cannot be empty."),
});

const updateOrgLogoSchema = z.object({
  logoUrl: z.string().url().nullable(),
});

const uploadOrgLogoSchema = z.object({
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml"]),
  dataBase64: z.string().min(1),
});

const MIME_TO_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
};

function generateSlug(name: string): string {
  return `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Math.floor(Math.random() * 10000)}`;
}

export async function listMyOrganizations(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;

  const memberships = await prisma.membership.findMany({
    where: { userId, status: "active" },
    include: {
      organization: {
        select: { id: true, name: true, slug: true, logoUrl: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const data = memberships.map((m) => ({
    id: m.organization.id,
    name: m.organization.name,
    slug: m.organization.slug,
    logo_url: m.organization.logoUrl,
    role: m.role,
  }));

  res.json({ data });
}

export async function createOrganization(req: AuthRequest, res: Response): Promise<void> {
  const { companyName } = createOrgSchema.parse(req.body);
  const user = req.user!;

  const fullName = user.fullName || user.email.split("@")[0] || "Unknown User";

  const org = await prisma.$transaction(async (tx) => {
    await tx.profile.upsert({
      where: { id: user.id },
      update: {},
      create: { id: user.id, fullName },
    });

    const createdOrg = await tx.organization.create({
      data: {
        name: companyName,
        slug: generateSlug(companyName),
      },
    });

    await tx.membership.create({
      data: {
        organizationId: createdOrg.id,
        userId: user.id,
        role: "owner",
        status: "active",
      },
    });

    return createdOrg;
  });

  res.status(201).json({
    success: true,
    data: {
      id: org.id,
      name: org.name,
      slug: org.slug,
      logo_url: org.logoUrl,
    },
  });
}

export async function getCurrentOrganization(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const org = await prisma.organization.findUnique({
    where: { id: orgId },
    select: { id: true, name: true, slug: true, logoUrl: true },
  });

  if (!org) {
    throw new HttpError(404, "Organization not found");
  }

  res.json({
    data: {
      id: org.id,
      name: org.name,
      slug: org.slug,
      logo_url: org.logoUrl,
      role: req.orgContext!.role,
    },
  });
}

export async function updateOrgName(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const { name } = updateOrgNameSchema.parse(req.body);

  await prisma.organization.update({
    where: { id: orgId },
    data: { name },
  });

  res.json({ success: true });
}

export async function updateOrgLogo(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const { logoUrl } = updateOrgLogoSchema.parse(req.body);

  await prisma.organization.update({
    where: { id: orgId },
    data: { logoUrl },
  });

  res.json({ success: true });
}

/**
 * Receives a base64-encoded image, stores it on Express static `/uploads/org-logos`,
 * and updates Organization.logoUrl.
 */
export async function uploadOrgLogo(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const { mimeType, dataBase64 } = uploadOrgLogoSchema.parse(req.body);

  const cleanBase64 = dataBase64.includes(",")
    ? dataBase64.split(",", 2)[1]
    : dataBase64;
  const buffer = Buffer.from(cleanBase64, "base64");

  if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
    throw new HttpError(400, "Logo image must be between 1 byte and 2MB.");
  }

  const ext = MIME_TO_EXT[mimeType] || "png";
  const fileName = `${orgId}-${Date.now()}.${ext}`;
  const dirPath = path.resolve(process.cwd(), "uploads", "org-logos");
  await fs.mkdir(dirPath, { recursive: true });
  await fs.writeFile(path.join(dirPath, fileName), buffer);

  const logoUrl = `${env.BACKEND_URL}/uploads/org-logos/${fileName}`;

  await prisma.organization.update({
    where: { id: orgId },
    data: { logoUrl },
  });

  res.json({ success: true, logoUrl });
}

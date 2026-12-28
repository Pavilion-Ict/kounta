import { Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { AuthRequest } from "../middleware/auth";
import { HttpError } from "../middleware/errorHandler";
import { hashPassword, signAuthToken } from "../services/authService";

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(1, "Full name cannot be empty."),
});

const updateEmailSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

const updatePasswordSchema = z.object({
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export async function getAccountProfile(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const profile = await prisma.profile.findUnique({
    where: { id: userId },
    select: { id: true, fullName: true },
  });

  res.json({
    data: {
      id: userId,
      email: req.user!.email,
      fullName: profile?.fullName || req.user!.fullName || "",
    },
  });
}

export async function updateAccountProfile(req: AuthRequest, res: Response): Promise<void> {
  const { fullName } = updateProfileSchema.parse(req.body);
  const userId = req.user!.id;

  const user = await prisma.$transaction(async (tx) => {
    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: { fullName },
    });
    await tx.profile.upsert({
      where: { id: userId },
      update: { fullName },
      create: { id: userId, fullName },
    });
    return updatedUser;
  });

  const token = signAuthToken(user);
  res.json({ success: true, token, message: "Profile updated successfully." });
}

export async function updateAccountEmail(req: AuthRequest, res: Response): Promise<void> {
  const { email } = updateEmailSchema.parse(req.body);
  const cleanEmail = email.toLowerCase();
  const userId = req.user!.id;

  const conflict = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (conflict && conflict.id !== userId) {
    throw new HttpError(409, "That email address is already in use.");
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { email: cleanEmail },
  });

  const token = signAuthToken(updatedUser);
  res.json({
    success: true,
    token,
    email: updatedUser.email,
    message: "Email updated successfully.",
  });
}

export async function updateAccountPassword(req: AuthRequest, res: Response): Promise<void> {
  const { password } = updatePasswordSchema.parse(req.body);
  const passwordHash = await hashPassword(password);

  await prisma.user.update({
    where: { id: req.user!.id },
    data: { passwordHash },
  });

  res.json({ success: true, message: "Password updated successfully." });
}

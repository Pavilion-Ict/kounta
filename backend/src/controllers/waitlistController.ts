import { Request, Response } from "express";
import { z } from "zod";

const waitlistSchema = z.object({
  email: z.string().trim().email("Please enter a valid work email address."),
  source: z.enum(["hero", "footer"]).optional().default("hero"),
});

export async function joinWaitlist(req: Request, res: Response): Promise<void> {
  const { email, source } = waitlistSchema.parse({
    email: typeof req.body?.email === "string" ? req.body.email.toLowerCase() : req.body?.email,
    source: req.body?.source === "footer" ? "footer" : "hero",
  });

  res.status(201).json({
    ok: true,
    email,
    source,
    message: "You're on the list. We'll send one email when your workspace invite is ready.",
  });
}

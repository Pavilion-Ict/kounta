import dotenv from "dotenv";
import path from "path";
import { z } from "zod";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  BACKEND_URL: z.string().url().default("http://localhost:5000"),
  CORS_ORIGIN: z.string().default(process.env.APP_URL || "http://localhost:3000"),
  JWT_SECRET: z.string().min(16).default("kounta-dev-secret-change-in-production"),
  DATABASE_URL: z.string().optional(),
  DIRECT_URL: z.string().optional(),
  COP_SECRET_PIN: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().default("Kounta <noreply@kounta.app>"),
});

export const env = EnvSchema.parse({
  PORT: process.env.PORT || process.env.SERVER_PORT,
  NODE_ENV: process.env.NODE_ENV,
  APP_URL: process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL,
  BACKEND_URL: process.env.BACKEND_URL,
  CORS_ORIGIN: process.env.CORS_ORIGIN,
  JWT_SECRET: process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET,
  DATABASE_URL: process.env.DATABASE_URL,
  DIRECT_URL: process.env.DIRECT_URL,
  COP_SECRET_PIN: process.env.COP_SECRET_PIN,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: process.env.SMTP_PORT,
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASS: process.env.SMTP_PASS,
  SMTP_FROM: process.env.SMTP_FROM,
});

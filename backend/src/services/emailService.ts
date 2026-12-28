import nodemailer from "nodemailer";
import { env } from "../config/env";

function createTransporter() {
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Sends a team invitation email with the generated magic-link acceptance URL.
 */
export async function sendInviteEmail({
  to,
  inviterName,
  orgName,
  role,
  inviteUrl,
}: {
  to: string;
  inviterName: string;
  orgName: string;
  role: string;
  inviteUrl: string;
}): Promise<void> {
  const transporter = createTransporter();
  const roleLabel = role === "owner" ? "Owner" : "Staff";
  const safeInviter = escapeHtml(inviterName);
  const safeOrg = escapeHtml(orgName);

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: Arial, sans-serif; background: #f4f4f7; margin: 0; padding: 0;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background: #f4f4f7; padding: 40px 20px;">
        <tr>
          <td align="center">
            <table width="560" cellpadding="0" cellspacing="0" style="background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
              <tr>
                <td style="background: #3E4095; padding: 32px 40px; text-align: center;">
                  <h1 style="color: #ffffff; margin: 0; font-size: 28px; letter-spacing: 2px; text-transform: uppercase;">Kounta</h1>
                </td>
              </tr>
              <tr>
                <td style="padding: 40px;">
                  <h2 style="margin: 0 0 16px; color: #111827; font-size: 22px;">You've been invited!</h2>
                  <p style="color: #4b5563; line-height: 1.6; margin: 0 0 12px;">
                    <strong>${safeInviter}</strong> has invited you to join <strong>${safeOrg}</strong> on Kounta as a <strong>${roleLabel}</strong>.
                  </p>
                  <p style="color: #4b5563; line-height: 1.6; margin: 0 0 28px;">
                    Click the button below to accept the invitation and access your workspace.
                    If you don't have an account yet, one will be created for you automatically.
                  </p>
                  <table cellpadding="0" cellspacing="0" style="margin: 0 auto 28px;">
                    <tr>
                      <td style="background: #3E4095; border-radius: 8px; padding: 14px 32px;">
                        <a href="${inviteUrl}" style="color: #ffffff; text-decoration: none; font-weight: bold; font-size: 15px;">Accept Invitation</a>
                      </td>
                    </tr>
                  </table>
                  <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                    If you didn't expect this invitation, you can safely ignore this email.
                    This link expires in 1 hour — if it has expired, ask the owner to resend.
                  </p>
                </td>
              </tr>
              <tr>
                <td style="background: #f9fafb; padding: 20px 40px; text-align: center; border-top: 1px solid #e5e7eb;">
                  <p style="color: #9ca3af; font-size: 11px; margin: 0;">Kounta · Business Management Platform</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const text = [
    `You've been invited to join ${orgName} on Kounta as a ${roleLabel}.`,
    `${inviterName} sent you this invitation.`,
    "",
    `Accept your invitation here: ${inviteUrl}`,
    "",
    "If you didn't expect this, you can ignore this email.",
  ].join("\n");

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to,
    subject: `You've been invited to join ${orgName} on Kounta`,
    html,
    text,
  });
}

/**
 * Sends a password reset link email.
 */
export async function sendPasswordResetEmail({
  to,
  resetUrl,
}: {
  to: string;
  resetUrl: string;
}): Promise<void> {
  const transporter = createTransporter();

  const html = `
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; background: #f4f4f7; margin: 0; padding: 40px 20px;">
      <table width="560" align="center" cellpadding="0" cellspacing="0" style="background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
        <tr>
          <td style="background: #3E4095; padding: 28px 40px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 26px; letter-spacing: 2px; text-transform: uppercase;">Kounta</h1>
          </td>
        </tr>
        <tr>
          <td style="padding: 36px 40px;">
            <h2 style="margin: 0 0 12px; color: #111827; font-size: 20px;">Reset your password</h2>
            <p style="color: #4b5563; line-height: 1.6; margin: 0 0 24px;">
              We received a request to reset your Kounta password. Click below to choose a new password.
            </p>
            <table cellpadding="0" cellspacing="0" style="margin: 0 auto 24px;">
              <tr>
                <td style="background: #3E4095; border-radius: 8px; padding: 12px 28px;">
                  <a href="${resetUrl}" style="color: #ffffff; text-decoration: none; font-weight: bold; font-size: 14px;">Reset Password</a>
                </td>
              </tr>
            </table>
            <p style="color: #9ca3af; font-size: 12px; margin: 0;">
              This link expires in 1 hour. If you did not request a password reset, you can safely ignore this email.
            </p>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to,
    subject: "Reset your Kounta password",
    html,
    text: `Reset your Kounta password: ${resetUrl}\n\nThis link expires in 1 hour.`,
  });
}

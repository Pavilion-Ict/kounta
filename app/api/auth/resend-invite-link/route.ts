import { NextRequest, NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { sendInviteEmail } from "@/utils/email";

function getAdminClient() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
  return createAdminClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!);
}

export async function POST(req: NextRequest) {
  try {
    const { token } = await req.json();
    if (!token) {
      return NextResponse.json({ error: "Missing invite token." }, { status: 400 });
    }

    const admin = getAdminClient();

    // Look up the invitation by token
    const { data: invitation, error: invErr } = await admin
      .from("invitations")
      .select("*, organizations(id, name)")
      .eq("token", token)
      .is("accepted_at", null)
      .single();

    if (invErr || !invitation) {
      return NextResponse.json(
        { error: "Invitation not found or already accepted. Ask the owner to re-invite you." },
        { status: 404 }
      );
    }

    const appUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const acceptInviteUrl = `${appUrl}/auth/accept-invite?token=${token}`;
    const callbackUrl = `${appUrl}/auth/callback?next=${encodeURIComponent(acceptInviteUrl)}`;

    // Generate a fresh magic link for the invitee
    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email: invitation.email,
      options: { redirectTo: callbackUrl },
    });

    if (linkError || !linkData?.properties?.action_link) {
      return NextResponse.json(
        { error: "Could not generate sign-in link. Please contact support." },
        { status: 500 }
      );
    }

    const orgName = (invitation.organizations as any)?.name || "your organization";
    const roleLabel = invitation.role === "owner" ? "Owner" : "Staff";

    await sendInviteEmail({
      to: invitation.email,
      inviterName: "Kounta",
      orgName,
      role: invitation.role,
      inviteUrl: linkData.properties.action_link,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("resend-invite-link error:", err);
    return NextResponse.json({ error: "Failed to resend invite link." }, { status: 500 });
  }
}

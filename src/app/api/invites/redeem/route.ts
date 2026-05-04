import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { code?: string };
    const code = (body.code ?? "").trim();
    if (!code) return err("Invite code required");

    const invite = await prisma.inviteCode.findUnique({
      where: { code },
      include: { campaign: true },
    });
    if (!invite) return err("Invalid invite code", 404);
    if (invite.usedById) return err("This invite has already been used", 409);
    if (invite.expiresAt && invite.expiresAt < new Date())
      return err("This invite has expired", 410);

    // Return invite info (does not consume it — consumption happens on register)
    return json({
      valid: true,
      role: invite.role,
      campaignId: invite.campaignId,
      campaignName: invite.campaign?.name ?? null,
    });
  } catch (e) {
    return asResponse(e);
  }
}

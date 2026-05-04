import { getSession } from "@/lib/session";
import { json, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const s = await getSession();
    return json({
      userId: s.userId ?? null,
      username: s.username ?? null,
      role: s.role ?? null,
    });
  } catch (e) {
    return asResponse(e);
  }
}

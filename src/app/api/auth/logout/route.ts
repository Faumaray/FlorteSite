import { getSession } from "@/lib/session";
import { json, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const s = await getSession();
    s.destroy();
    return json({ ok: true });
  } catch (e) {
    return asResponse(e);
  }
}

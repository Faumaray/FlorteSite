import { requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";
import { applyPlan, parseFantasyTown } from "@/lib/import";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    await requireDm();
    const url = new URL(req.url);
    const action = url.searchParams.get("action") ?? "preview";
    const b = (await req.json()) as Partial<{
      input: string; isPublic: boolean;
    }>;
    if (!b.input || typeof b.input !== "string")
      return err("input (string) required");
    const plan = parseFantasyTown(b.input, { isPublic: b.isPublic });
    if (action === "apply") {
      const result = await applyPlan(plan, {});
      return json({ plan, result });
    }
    return json({ plan });
  } catch (e) {
    return asResponse(e);
  }
}

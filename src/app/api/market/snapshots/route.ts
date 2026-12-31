import { getAllSnapshots, getSnapshot } from "@/lib/market";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const raw = url.searchParams.get("symbols");
  const now = Date.now();
  if (!raw) {
    return Response.json({ ok: true, snapshots: getAllSnapshots(now), time: now }, {
      headers: { "cache-control": "no-store" },
    });
  }
  const list = raw
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  const snapshots = list
    .map((s) => getSnapshot(s, now))
    .filter((s): s is NonNullable<typeof s> => s !== null);
  return Response.json({ ok: true, snapshots, time: now }, {
    headers: { "cache-control": "no-store" },
  });
}

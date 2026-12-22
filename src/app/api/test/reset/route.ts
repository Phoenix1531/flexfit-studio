// Test-only: reseeds the database so automated QA starts from known data.
// Exists only where ALFRED_RESET_TOKEN is set (staging, QA); never set it in production.
import { timingSafeEqual } from "node:crypto";
import { seed } from "@/db/seed";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const token = process.env.ALFRED_RESET_TOKEN;
  if (!token) return new Response("Not found", { status: 404 });
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${token}`);
  if (given.length !== want.length || !timingSafeEqual(given, want)) {
    return new Response("Unauthorized", { status: 401 });
  }
  await seed();
  return Response.json({ ok: true });
}

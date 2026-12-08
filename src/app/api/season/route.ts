import { eq, and, sql } from "drizzle-orm";
import { db } from "@/db";
import * as S from "@/db/schema";
import { getSessionUser, unauthorized, getActiveSeason } from "@/lib/server";
import { finishSeason } from "@/lib/season";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();
    const season = await getActiveSeason();
    if (!season) return Response.json({ season: null });
    const total = await db.select({ c: sql<number>`count(*)` }).from(S.matches).where(eq(S.matches.seasonId, season.id));
    const played = await db.select({ c: sql<number>`count(*)` }).from(S.matches).where(and(eq(S.matches.seasonId, season.id), eq(S.matches.status, "played")));
    const champs = await db.select().from(S.seasons).where(eq(S.seasons.status, "finished")).orderBy(S.seasons.number).limit(10);
    return Response.json({
      season,
      total: Number(total[0]?.c ?? 0),
      played: Number(played[0]?.c ?? 0),
      complete: Number(total[0]?.c ?? 0) > 0 && Number(played[0]?.c ?? 0) === Number(total[0]?.c ?? 0),
      history: champs,
    });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();
    const body = await req.json().catch(() => ({}));
    if (body.action === "finish") {
      const result = await finishSeason();
      return Response.json({ ok: true, ...result });
    }
    return Response.json({ error: "عملیات نامشخص" }, { status: 400 });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

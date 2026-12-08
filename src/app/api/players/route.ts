import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import * as S from "@/db/schema";
import { getSessionUser, unauthorized } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    if (id) {
      const rows = await db.select().from(S.players).where(eq(S.players.id, Number(id))).limit(1);
      const p = rows[0];
      if (!p) return Response.json({ error: "بازیکن یافت نشد" }, { status: 404 });
      let club = null;
      if (p.clubId) {
        club = (await db.select().from(S.clubs).where(eq(S.clubs.id, p.clubId)).limit(1))[0] ?? null;
      }
      const history = await db.select().from(S.transferHistory).where(eq(S.transferHistory.playerId, p.id)).limit(10);
      return Response.json({ player: p, club, history });
    }
    // list with filters
    const search = url.searchParams.get("search") ?? "";
    const pos = url.searchParams.get("pos") ?? "";
    const group = url.searchParams.get("group") ?? "";
    const min = Number(url.searchParams.get("min") ?? 0);
    const max = Number(url.searchParams.get("max") ?? 99);
    const sort = url.searchParams.get("sort") ?? "overall";
    const realOnly = url.searchParams.get("real") === "1";
    const clubId = url.searchParams.get("clubId");
    const free = url.searchParams.get("free");
    const limit = Math.min(100, Number(url.searchParams.get("limit") ?? 40));
    const offset = Number(url.searchParams.get("offset") ?? 0);

    let rows = await db.select().from(S.players).limit(12000);
    if (realOnly) rows = rows.filter((p) => !p.isPlaceholder && !p.isYouth);
    if (clubId) rows = rows.filter((p) => p.clubId === Number(clubId));
    if (free === "1") rows = rows.filter((p) => !p.clubId && !p.isYouth);
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter((p) => p.name.toLowerCase().includes(q));
    }
    if (pos) rows = rows.filter((p) => p.position === pos);
    if (group) rows = rows.filter((p) => p.positionGroup === group);
    rows = rows.filter((p) => p.overall >= min && p.overall <= max);
    if (sort === "value") rows.sort((a, b) => b.marketValue - a.marketValue);
    else if (sort === "age") rows.sort((a, b) => a.age - b.age);
    else if (sort === "goals") rows.sort((a, b) => b.goals - a.goals);
    else rows.sort((a, b) => b.overall - a.overall);

    const total = rows.length;
    const page = rows.slice(offset, offset + limit);
    // attach club names
    const clubs = await db.select().from(S.clubs);
    const clubById = new Map(clubs.map((c) => [c.id, c]));
    const data = page.map((p) => ({
      ...p,
      clubName: p.clubId ? clubById.get(p.clubId)?.faName ?? "" : p.isYouth ? "آکادمی" : "بازیکن آزاد",
      clubShort: p.clubId ? clubById.get(p.clubId)?.shortName ?? "" : "FA",
    }));
    return Response.json({ players: data, total });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

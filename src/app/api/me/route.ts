import { eq, or, and, sql, desc } from "drizzle-orm";
import { db } from "@/db";
import * as S from "@/db/schema";
import { getSessionUser, unauthorized, clubWorldRank, getActiveSeason, recomputeClub } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();

    let club = null;
    let nextMatch = null;
    let lastResults: unknown[] = [];
    let rank = 0;
    let squadSize = 0;
    let unread = 0;
    let standing = null;

    if (user.clubId) {
      await recomputeClub(user.clubId);
      const c = await db.select().from(S.clubs).where(eq(S.clubs.id, user.clubId)).limit(1);
      club = c[0] ?? null;
      rank = await clubWorldRank(user.clubId);
      const sq = await db
        .select({ c: sql<number>`count(*)` })
        .from(S.players)
        .where(eq(S.players.clubId, user.clubId));
      squadSize = Number(sq[0]?.c ?? 0);

      // next match
      const upcoming = await db
        .select()
        .from(S.matches)
        .where(
          and(
            eq(S.matches.status, "scheduled"),
            or(eq(S.matches.homeClubId, user.clubId), eq(S.matches.awayClubId, user.clubId))
          )
        )
        .orderBy(S.matches.round, S.matches.id)
        .limit(1);
      if (upcoming[0]) {
        const m = upcoming[0];
        const home = (await db.select().from(S.clubs).where(eq(S.clubs.id, m.homeClubId)).limit(1))[0];
        const away = (await db.select().from(S.clubs).where(eq(S.clubs.id, m.awayClubId)).limit(1))[0];
        nextMatch = { ...m, home, away };
      }
      // last 5 results
      const recent = await db
        .select()
        .from(S.matches)
        .where(
          and(
            eq(S.matches.status, "played"),
            or(eq(S.matches.homeClubId, user.clubId), eq(S.matches.awayClubId, user.clubId))
          )
        )
        .orderBy(desc(S.matches.playedAt))
        .limit(5);
      lastResults = await Promise.all(
        recent.map(async (m) => {
          const home = (await db.select().from(S.clubs).where(eq(S.clubs.id, m.homeClubId)).limit(1))[0];
          const away = (await db.select().from(S.clubs).where(eq(S.clubs.id, m.awayClubId)).limit(1))[0];
          return { ...m, home, away };
        })
      );
      // league standing position
      if (club) {
        const league = (await db.select().from(S.leagues).where(eq(S.leagues.name, club.league)).limit(1))[0];
        if (league) {
          const table = await db
            .select()
            .from(S.standings)
            .where(eq(S.standings.leagueId, league.id))
            .orderBy(sql`${S.standings.points} DESC, (${S.standings.gf} - ${S.standings.ga}) DESC`);
          const idx = table.findIndex((t) => t.clubId === user.clubId);
          standing = { position: idx + 1, total: table.length, row: idx >= 0 ? table[idx] : null };
        }
      }
    }

    const notif = await db
      .select({ c: sql<number>`count(*)` })
      .from(S.notifications)
      .where(and(eq(S.notifications.userId, user.id), eq(S.notifications.isRead, false)));
    unread = Number(notif[0]?.c ?? 0);

    const season = await getActiveSeason();
    const today = new Date().toISOString().slice(0, 10);
    const canClaimDaily = user.lastDailyClaim !== today;

    return Response.json({
      user,
      club,
      nextMatch,
      lastResults,
      rank,
      squadSize,
      unread,
      standing,
      season,
      canClaimDaily,
    });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

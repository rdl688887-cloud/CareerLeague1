import { eq, and, sql } from "drizzle-orm";
import { db } from "@/db";
import * as S from "@/db/schema";
import { addTransaction, notify } from "./server";

function roundRobin(ids: number[]): { round: number; home: number; away: number }[] {
  const teams = [...ids];
  if (teams.length % 2 === 1) teams.push(-1);
  const n = teams.length;
  const rounds: { round: number; home: number; away: number }[] = [];
  const arr = [...teams];
  for (let r = 0; r < n - 1; r++) {
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      if (a === -1 || b === -1) continue;
      if (r % 2 === 0) rounds.push({ round: r + 1, home: a, away: b });
      else rounds.push({ round: r + 1, home: b, away: a });
    }
    arr.splice(1, 0, arr.pop() as number);
  }
  const total = rounds.length;
  for (let i = 0; i < total; i++) {
    const m = rounds[i];
    rounds.push({ round: m.round + (n - 1), home: m.away, away: m.home });
  }
  return rounds;
}

export async function finishSeason(): Promise<{ summary: string[]; newSeason: number }> {
  const summary: string[] = [];
  const active = (await db.select().from(S.seasons).where(eq(S.seasons.status, "active")).limit(1))[0];
  if (!active) throw new Error("فصل فعالی وجود ندارد");
  const scheduled = await db
    .select({ c: sql<number>`count(*)` })
    .from(S.matches)
    .where(and(eq(S.matches.seasonId, active.id), eq(S.matches.status, "scheduled")));
  if (Number(scheduled[0]?.c ?? 0) > 0) {
    throw new Error(`هنوز ${scheduled[0].c} مسابقه برگزار نشده است`);
  }

  const leagues = await db.select().from(S.leagues).where(eq(S.leagues.seasonId, active.id));
  const clubs = await db.select().from(S.clubs);
  const clubById = new Map(clubs.map((c) => [c.id, c]));

  // league champions & prizes
  for (const l of leagues.filter((x) => x.type === "league")) {
    const table = await db
      .select()
      .from(S.standings)
      .where(eq(S.standings.leagueId, l.id))
      .orderBy(sql`${S.standings.points} DESC, (${S.standings.gf} - ${S.standings.ga}) DESC, ${S.standings.gf} DESC`);
    const prizes = [20000000, 12000000, 7000000];
    table.slice(0, 3).forEach(async () => {});
    for (let i = 0; i < Math.min(3, table.length); i++) {
      const row = table[i];
      const c = clubById.get(row.clubId);
      if (!c) continue;
      await addTransaction(c.id, "income", "prize", prizes[i], `🏅 مقام ${i + 1} ${l.faName} - فصل ${active.number}`);
      if (i === 0) {
        await db.update(S.clubs).set({
          trophies: c.trophies + 1,
          titles: [...((c.titles as string[]) ?? []), `🏆 ${l.faName} - فصل ${active.number}`],
          reputation: Math.min(99, c.reputation + 2),
          fans: c.fans + Math.round(c.fans * 0.04) + 30000,
        }).where(eq(S.clubs.id, c.id));
        await db.insert(S.news).values({
          title: `🏆 ${c.faName} قهرمان ${l.faName} شد!`,
          body: `فصل ${active.number} با قهرمانی ${c.faName} به پایان رسید.`,
          tag: "league",
        });
        summary.push(`${l.faName}: ${c.faName}`);
      }
    }
  }

  // cup winner (already awarded at final) -> season champion
  const final = (
    await db.select().from(S.matches).where(
      and(eq(S.matches.seasonId, active.id), eq(S.matches.competition, "cup"), eq(S.matches.round, 15))
    )
  )[0];
  const cupWinner = (final?.report as unknown as { winnerId?: number } | null)?.winnerId ?? null;
  await db.update(S.seasons).set({ status: "finished", endDate: new Date(), championClubId: cupWinner }).where(eq(S.seasons.id, active.id));

  // ---- create new season ----
  const end = new Date();
  end.setDate(end.getDate() + 30);
  const ns = (
    await db.insert(S.seasons).values({ number: active.number + 1, name: `فصل ${active.number + 1}`, status: "active", endDate: end, currentRound: 1 }).returning()
  )[0];

  const newLeagueIds = new Map<string, number>();
  for (const l of leagues) {
    const ins = await db.insert(S.leagues).values({
      name: l.name, faName: l.faName, country: l.country, seasonId: ns.id, type: l.type, status: "active",
    }).returning({ id: S.leagues.id });
    newLeagueIds.set(l.name, ins[0].id);
  }

  // standings reset + fixtures
  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() + 1);
  for (const l of leagues.filter((x) => x.type === "league")) {
    const newLid = newLeagueIds.get(l.name);
    if (!newLid) continue;
    const oldRows = await db.select().from(S.standings).where(eq(S.standings.leagueId, l.id));
    const ids: number[] = [];
    for (const r of oldRows) {
      await db.insert(S.standings).values({ leagueId: newLid, clubId: r.clubId });
      ids.push(r.clubId);
    }
    const fixtures = roundRobin(ids);
    for (const f of fixtures) {
      const d = new Date(baseDate);
      d.setDate(d.getDate() + (f.round - 1));
      await db.insert(S.matches).values({
        leagueId: newLid, seasonId: ns.id, round: f.round, roundName: `هفته ${f.round}`,
        competition: "league", competitionFa: l.faName,
        homeClubId: f.home, awayClubId: f.away, status: "scheduled", scheduledAt: d,
      });
    }
  }

  // new cup R16: top 16 by points then power
  const ranked = [...clubs].sort((a, b) => b.points - a.points || b.power - a.power).slice(0, 16).map((c) => c.id);
  for (let i = ranked.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ranked[i], ranked[j]] = [ranked[j], ranked[i]];
  }
  const cupLid = newLeagueIds.get("Champions Cup");
  for (let i = 0; i < ranked.length; i += 2) {
    if (ranked[i + 1] == null) break;
    const d = new Date(baseDate);
    d.setDate(d.getDate() + 11);
    await db.insert(S.matches).values({
      leagueId: cupLid, seasonId: ns.id, round: 12, roundName: "یک‌هشتم نهایی",
      competition: "cup", competitionFa: "جام قهرمانان",
      homeClubId: ranked[i], awayClubId: ranked[i + 1], status: "scheduled", scheduledAt: d,
    });
  }

  // ---- reset clubs ----
  for (const c of clubs) {
    await db.update(S.clubs).set({
      wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0, morale: 70,
    }).where(eq(S.clubs.id, c.id));
  }

  // ---- loans return ----
  const loans = await db.select().from(S.transferHistory).where(
    and(eq(S.transferHistory.type, "loan"), eq(S.transferHistory.seasonId, active.id))
  );
  for (const ln of loans) {
    if (!ln.fromClubId) continue;
    await db.update(S.players).set({ clubId: ln.fromClubId }).where(eq(S.players.id, ln.playerId));
  }

  // ---- players: contracts tick, free agents, stat reset ----
  const allPlayers = await db.select().from(S.players).limit(5000);
  for (const p of allPlayers) {
    if (p.isYouth && !p.clubId) continue; // unsigned prospects stay
    const yearsLeft = (p.contractYears ?? 0) - 1;
    if (p.clubId && yearsLeft <= 0 && !p.isYouth) {
      // becomes free agent
      await db.update(S.players).set({
        clubId: null, contractYears: 0,
        goals: 0, assists: 0, appearances: 0, yellowCards: 0, suspension: 0,
        injuryDays: 0, injuryType: "", fitness: 95, form: 65,
      }).where(eq(S.players.id, p.id));
    } else {
      await db.update(S.players).set({
        contractYears: Math.max(0, yearsLeft),
        goals: 0, assists: 0, appearances: 0, yellowCards: 0, suspension: 0,
        injuryDays: 0, injuryType: "", fitness: 95, form: 65,
        avgRating: 6.8,
      }).where(eq(S.players.id, p.id));
    }
  }

  // ---- clean lineups of departed players ----
  const freshPlayers = await db.select().from(S.players).limit(5000);
  const clubOf = new Map(freshPlayers.map((p) => [p.id, p.clubId]));
  const allLineups = await db.select().from(S.lineups);
  for (const l of allLineups) {
    const starters = (l.starters as { playerId: number }[]).filter((s) => clubOf.get(s.playerId) === l.clubId);
    const subs = ((l.subs as number[]) ?? []).filter((id) => clubOf.get(id) === l.clubId);
    await db.update(S.lineups).set({ starters, subs }).where(eq(S.lineups.clubId, l.clubId));
  }

  // cancel pending offers
  await db.update(S.transferOffers).set({ status: "cancelled" }).where(eq(S.transferOffers.status, "pending"));

  await db.insert(S.news).values({
    title: `📰 فصل ${ns.number} آغاز شد!`,
    body: "برنامه مسابقات جدید منتشر شد. قراردادهای تمام‌شده آزاد شدند و بازیکنان قرضی برگشتند. موفق باشید!",
    tag: "season",
  });
  await notify(null, null, `📰 شروع فصل ${ns.number}`, "فصل جدید آغاز شد! برنامه مسابقات را بررسی کنید.", "season", "📰");

  summary.push(`فصل ${ns.number} ساخته شد`);
  return { summary, newSeason: ns.number };
}

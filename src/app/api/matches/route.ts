import { eq, and, or, sql, desc } from "drizzle-orm";
import { db } from "@/db";
import * as S from "@/db/schema";
import {
  getSessionUser, unauthorized, getUserClub, getClubPlayers,
  ensureLineup, addTransaction, notifyClubManagers, getActiveSeason, recomputeClub,
} from "@/lib/server";
import { simulateMatch, type SimPlayer, type LineupInput, type MatchReport } from "@/lib/match-engine";

export const dynamic = "force-dynamic";

type Match = typeof S.matches.$inferSelect;

function toSim(p: {
  id: number; name: string; position: string; positionGroup: string;
  overall: number; fitness: number; morale: number; form: number; injuryDays: number; suspension: number;
}): SimPlayer {
  return {
    id: p.id, name: p.name, position: p.position, positionGroup: p.positionGroup,
    overall: p.overall, fitness: p.fitness, morale: p.morale, form: p.form,
    injuryDays: p.injuryDays, suspension: p.suspension,
  };
}

function toLineupInput(l: { formation: string; mentality: string; starters: unknown; subs: unknown }): LineupInput {
  return {
    formation: l.formation ?? "4-3-3",
    mentality: l.mentality ?? "balanced",
    starters: (l.starters as LineupInput["starters"]) ?? [],
    subs: ((l.subs as number[]) ?? []) as number[],
  };
}

export async function playMatch(m: Match): Promise<MatchReport & { winnerId?: number; penalties?: [number, number] }> {
  const homeSquad = await getClubPlayers(m.homeClubId);
  const awaySquad = await getClubPlayers(m.awayClubId);
  const homeLineup = await ensureLineup(m.homeClubId);
  const awayLineup = await ensureLineup(m.awayClubId);
  if (!homeLineup || !awayLineup) throw new Error("lineup missing");

  const homeMap = new Map(homeSquad.map((p) => [p.id, toSim(p)]));
  const awayMap = new Map(awaySquad.map((p) => [p.id, toSim(p)]));
  const isFinal = m.competition === "cup" && m.roundName === "فینال";
  const report = simulateMatch(
    toLineupInput(homeLineup as unknown as { formation: string; mentality: string; starters: unknown; subs: unknown }),
    toLineupInput(awayLineup as unknown as { formation: string; mentality: string; starters: unknown; subs: unknown }),
    homeMap, awayMap,
    { homeAdvantage: !isFinal, competition: m.competition }
  );

  let winnerId: number | undefined;
  let penalties: [number, number] | undefined;
  if (m.competition === "cup" && report.homeScore === report.awayScore) {
    // penalty shootout
    const hp = 3 + Math.floor(Math.random() * 3);
    let ap = 3 + Math.floor(Math.random() * 3);
    if (ap === hp) ap = hp === 5 ? 4 : hp + 1;
    penalties = [hp, ap];
    winnerId = hp > ap ? m.homeClubId : m.awayClubId;
  } else if (m.competition === "cup") {
    winnerId = report.homeScore > report.awayScore ? m.homeClubId : m.awayClubId;
  }

  // ---- load clubs ----
  const home = (await db.select().from(S.clubs).where(eq(S.clubs.id, m.homeClubId)).limit(1))[0];
  const away = (await db.select().from(S.clubs).where(eq(S.clubs.id, m.awayClubId)).limit(1))[0];
  if (!home || !away) throw new Error("club missing");

  // ---- ticket income (home) ----
  const fac = (home.facilities as Record<string, number>) ?? {};
  const fillRate = Math.min(0.99, 0.55 + home.reputation / 250 + (home.morale / 100) * 0.15 + (fac.stadium ?? 1) * 0.02);
  const attendance = Math.round(home.capacity * fillRate);
  const vipMul = 1 + ((fac.vip ?? 1) - 1) * 0.12;
  const income = Math.round(attendance * home.ticketPrice * vipMul);
  const sponsorIncome = Math.round(home.sponsorWeekly / 2 + ((fac.shop ?? 1) - 1) * 40000);
  const awaySponsor = Math.round(away.sponsorWeekly / 2);

  // ---- persist match ----
  const fullReport = {
    ...report,
    winnerId,
    penalties,
    attendance,
    isFinal,
    homeFormation: (homeLineup as { formation: string }).formation,
    awayFormation: (awayLineup as { formation: string }).formation,
  };
  await db.update(S.matches).set({
    homeScore: report.homeScore,
    awayScore: report.awayScore,
    status: "played",
    playedAt: new Date(),
    report: fullReport,
    incomeHome: income,
  }).where(eq(S.matches.id, m.id));

  // ---- standings (league only) ----
  const hw = report.homeScore > report.awayScore;
  const draw = report.homeScore === report.awayScore;
  if (m.competition === "league" && m.leagueId) {
    const hs = (await db.select().from(S.standings).where(and(eq(S.standings.leagueId, m.leagueId), eq(S.standings.clubId, m.homeClubId))).limit(1))[0];
    const as = (await db.select().from(S.standings).where(and(eq(S.standings.leagueId, m.leagueId), eq(S.standings.clubId, m.awayClubId))).limit(1))[0];
    if (hs && as) {
      await db.update(S.standings).set({
        played: hs.played + 1,
        won: hs.won + (hw ? 1 : 0),
        drawn: hs.drawn + (draw ? 1 : 0),
        lost: hs.lost + (!hw && !draw ? 1 : 0),
        gf: hs.gf + report.homeScore,
        ga: hs.ga + report.awayScore,
        points: hs.points + (hw ? 3 : draw ? 1 : 0),
      }).where(eq(S.standings.id, hs.id));
      await db.update(S.standings).set({
        played: as.played + 1,
        won: as.won + (!hw && !draw ? 1 : 0),
        drawn: as.drawn + (draw ? 1 : 0),
        lost: as.lost + (hw ? 1 : 0),
        gf: as.gf + report.awayScore,
        ga: as.ga + report.homeScore,
        points: as.points + (!hw && !draw ? 3 : draw ? 1 : 0),
      }).where(eq(S.standings.id, as.id));
    }
  }

  // ---- clubs record / fans / morale ----
  const fansDelta = (won: boolean, lost: boolean, base: number) =>
    won ? Math.round(base * 0.012 + 800) : lost ? -Math.round(base * 0.004) : Math.round(base * 0.002);
  await db.update(S.clubs).set({
    wins: home.wins + (hw ? 1 : 0),
    draws: home.draws + (draw ? 1 : 0),
    losses: home.losses + (!hw && !draw ? 1 : 0),
    goalsFor: home.goalsFor + report.homeScore,
    goalsAgainst: home.goalsAgainst + report.awayScore,
    points: home.points + (hw ? 3 : draw ? 1 : 0),
    fans: Math.max(1000, home.fans + fansDelta(hw, !hw && !draw, home.fans)),
    morale: Math.max(20, Math.min(99, home.morale + (hw ? 5 : draw ? 1 : -5))),
    reputation: Math.max(30, Math.min(99, home.reputation + (hw && report.awayScore === 0 ? 1 : 0))),
  }).where(eq(S.clubs.id, home.id));
  await db.update(S.clubs).set({
    wins: away.wins + (!hw && !draw ? 1 : 0),
    draws: away.draws + (draw ? 1 : 0),
    losses: away.losses + (hw ? 1 : 0),
    goalsFor: away.goalsFor + report.awayScore,
    goalsAgainst: away.goalsAgainst + report.homeScore,
    points: away.points + (!hw && !draw ? 3 : draw ? 1 : 0),
    fans: Math.max(1000, away.fans + fansDelta(!hw && !draw, hw, away.fans)),
    morale: Math.max(20, Math.min(99, away.morale + (!hw && !draw ? 5 : draw ? 1 : -5))),
  }).where(eq(S.clubs.id, away.id));

  // ---- players update ----
  const scorerIds = new Map<number, number>();
  const assisterIds = new Map<number, number>();
  for (const g of [...report.goalsHome, ...report.goalsAway]) {
    scorerIds.set(g.scorerId, (scorerIds.get(g.scorerId) ?? 0) + 1);
    if (g.assistId) assisterIds.set(g.assistId, (assisterIds.get(g.assistId) ?? 0) + 1);
  }
  const yellowIds = new Set(report.events.filter((e) => e.type === "yellow" && e.playerId).map((e) => e.playerId as number));
  const redIds = new Set(report.events.filter((e) => e.type === "red" && e.playerId).map((e) => e.playerId as number));
  const injuryMap = new Map(report.injuries.map((i) => [i.playerId, i]));
  const playedIds = new Set<number>([
    ...(toLineupInput(homeLineup as unknown as { formation: string; mentality: string; starters: unknown; subs: unknown }).starters.map((s) => s.playerId)),
    ...(toLineupInput(awayLineup as unknown as { formation: string; mentality: string; starters: unknown; subs: unknown }).starters.map((s) => s.playerId)),
  ]);

  for (const p of [...homeSquad, ...awaySquad]) {
    const played = playedIds.has(p.id);
    const rating = report.ratings[p.id];
    const goals = scorerIds.get(p.id) ?? 0;
    const assists = assisterIds.get(p.id) ?? 0;
    const inj = injuryMap.get(p.id);
    const gotRed = redIds.has(p.id);
    const gotYellow = yellowIds.has(p.id);
    let yellows = p.yellowCards + (gotYellow ? 1 : 0);
    let suspension = Math.max(0, p.suspension - (played ? 1 : 0));
    if (gotRed) suspension = 1;
    if (yellows >= 5) {
      suspension = Math.max(suspension, 1);
      yellows = 0;
    }
    // form drift toward rating
    const newForm = rating != null ? Math.round(p.form * 0.6 + (rating - 5.5) * 40 * 0.4) : p.form;
    await db.update(S.players).set({
      appearances: p.appearances + (played ? 1 : 0),
      goals: p.goals + goals,
      assists: p.assists + assists,
      avgRating: rating != null ? Math.round(((p.avgRating * p.appearances + rating) / (p.appearances + 1)) * 10) / 10 : p.avgRating,
      form: Math.max(30, Math.min(99, newForm)),
      fitness: played
        ? Math.max(15, p.fitness - (report.fitnessLoss[p.id] ?? 10))
        : Math.min(100, p.fitness + 10),
      morale: Math.max(20, Math.min(99, p.morale + goals * 4 + assists * 2 + (rating != null && rating >= 8 ? 3 : 0))),
      injuryDays: inj ? p.injuryDays + inj.days : Math.max(0, p.injuryDays - 3),
      injuryType: inj ? inj.type : p.injuryDays - 3 > 0 ? p.injuryType : "",
      suspension,
      yellowCards: yellows,
    }).where(eq(S.players.id, p.id));
  }

  // ---- money ----
  await addTransaction(home.id, "income", "ticket", income, `🎟️ فروش بلیت (${attendance.toLocaleString()} تماشاگر)`);
  await addTransaction(home.id, "income", "sponsor", sponsorIncome, `📢 درآمد اسپانسر و فروشگاه`);
  await addTransaction(away.id, "income", "sponsor", awaySponsor, `📢 درآمد اسپانسر`);
  const prizeHome = hw ? 400000 : draw ? 150000 : 50000;
  const prizeAway = !hw && !draw ? 400000 : draw ? 150000 : 50000;
  await addTransaction(home.id, "income", "prize", prizeHome, `⚽ پاداش مسابقه`);
  await addTransaction(away.id, "income", "prize", prizeAway, `⚽ پاداش مسابقه`);
  // wages per match (half week)
  const homeWages = Math.round(homeSquad.reduce((a, p) => a + p.wage, 0) / 2);
  const awayWages = Math.round(awaySquad.reduce((a, p) => a + p.wage, 0) / 2);
  await addTransaction(home.id, "expense", "wage", homeWages, `💸 دستمزد بازیکنان`);
  await addTransaction(away.id, "expense", "wage", awayWages, `💸 دستمزد بازیکنان`);

  await recomputeClub(home.id);
  await recomputeClub(away.id);

  // ---- notifications ----
  const scoreLine = `${home.faName} ${report.homeScore} - ${report.awayScore} ${away.faName}`;
  await notifyClubManagers(home.id, `⚽ پایان مسابقه: ${scoreLine}`, `${m.competitionFa} • ${m.roundName}\n⭐ بهترین بازیکن: ${report.motmName}\n👥 تماشاگر: ${attendance.toLocaleString()}`, "match", "⚽");
  await notifyClubManagers(away.id, `⚽ پایان مسابقه: ${scoreLine}`, `${m.competitionFa} • ${m.roundName}\n⭐ بهترین بازیکن: ${report.motmName}`, "match", "⚽");
  for (const inj of report.injuries) {
    const pl = [...homeSquad, ...awaySquad].find((p) => p.id === inj.playerId);
    if (pl?.clubId) {
      await notifyClubManagers(pl.clubId, `🚑 مصدومیت ${inj.name}`, `${inj.type} — حدود ${inj.days} روز دوری از میادین`, "injury", "🚑");
    }
  }

  // ---- cup advancement ----
  if (m.competition === "cup") {
    await advanceCup(m.seasonId, m.round, m.leagueId);
  }

  return { ...report, winnerId, penalties };
}

const CUP_STAGES: Record<number, { next: number; name: string }> = {
  12: { next: 13, name: "یک‌چهارم نهایی" },
  13: { next: 14, name: "نیمه‌نهایی" },
  14: { next: 15, name: "فینال" },
};

async function advanceCup(seasonId: number, round: number, leagueId: number | null) {
  const stage = CUP_STAGES[round];
  // check all played in this round
  const roundMatches = await db.select().from(S.matches).where(
    and(eq(S.matches.seasonId, seasonId), eq(S.matches.round, round), eq(S.matches.competition, "cup"))
  );
  if (roundMatches.some((x) => x.status !== "played")) return;
  const winners: number[] = [];
  for (const x of roundMatches.sort((a, b) => a.id - b.id)) {
    const rep = x.report as unknown as { winnerId?: number } | null;
    if (rep?.winnerId) winners.push(rep.winnerId);
    else if ((x.homeScore ?? 0) > (x.awayScore ?? 0)) winners.push(x.homeClubId);
    else winners.push(x.awayClubId);
  }
  if (round === 15) {
    // champion!
    const champId = winners[0];
    const champ = (await db.select().from(S.clubs).where(eq(S.clubs.id, champId)).limit(1))[0];
    if (champ) {
      await db.update(S.clubs).set({
        trophies: champ.trophies + 1,
        titles: [...((champ.titles as string[]) ?? []), `🏆 جام قهرمانان فصل ${seasonId}`],
        reputation: Math.min(99, champ.reputation + 3),
        fans: champ.fans + Math.round(champ.fans * 0.05) + 50000,
      }).where(eq(S.clubs.id, champId));
      await addTransaction(champId, "income", "prize", 25000000, "🏆 قهرمانی جام قهرمانان!");
      await db.insert(S.news).values({
        title: `🏆 ${champ.faName} قهرمان جام قهرمانان شد!`,
        body: `در یک فینال به‌یادماندنی، ${champ.faName} جام را بالای سر برد و ۲۵ میلیون یورو جایزه گرفت.`,
        tag: "cup",
      });
      await notifyClubManagers(champId, "🏆 قهرمانی!", "تیم شما قهرمان جام قهرمانان شد! جام و جایزه ۲۵ میلیون یورویی به باشگاه رسید.", "trophy", "🏆");
      // runner-up prize
      const final = roundMatches[0];
      const runnerId = final.homeClubId === champId ? final.awayClubId : final.homeClubId;
      await addTransaction(runnerId, "income", "prize", 12000000, "🥈 نایب‌قهرمانی جام قهرمانان");
    }
    return;
  }
  if (!stage) return;
  // create next round
  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() + 2);
  for (let i = 0; i < winners.length; i += 2) {
    if (winners[i + 1] == null) break;
    await db.insert(S.matches).values({
      leagueId,
      seasonId,
      round: stage.next,
      roundName: stage.name,
      competition: "cup",
      competitionFa: "جام قهرمانان",
      homeClubId: winners[i],
      awayClubId: winners[i + 1],
      status: "scheduled",
      scheduledAt: baseDate,
    });
  }
  await db.insert(S.news).values({
    title: `قرعه‌کشی ${stage.name} جام قهرمانان 🗳️`,
    body: `بازی‌های مرحله ${stage.name} مشخص شد.`,
    tag: "cup",
  });
}

export async function GET(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();
    const url = new URL(req.url);
    const matchId = url.searchParams.get("id");
    if (matchId) {
      const m = (await db.select().from(S.matches).where(eq(S.matches.id, Number(matchId))).limit(1))[0];
      if (!m) return Response.json({ error: "مسابقه یافت نشد" }, { status: 404 });
      const home = (await db.select().from(S.clubs).where(eq(S.clubs.id, m.homeClubId)).limit(1))[0];
      const away = (await db.select().from(S.clubs).where(eq(S.clubs.id, m.awayClubId)).limit(1))[0];
      return Response.json({ match: { ...m, home, away } });
    }
    const club = await getUserClub(user);
    const view = url.searchParams.get("view") ?? "all";
    const leagueFilter = url.searchParams.get("league") ?? "";

    const allClubs = await db.select().from(S.clubs);
    const clubById = new Map(allClubs.map((c) => [c.id, c]));
    const withClubs = async (list: Match[]) => {
      return list.map((m) => ({ ...m, home: clubById.get(m.homeClubId), away: clubById.get(m.awayClubId) }));
    };

    // fixtures
    let fixtures: Match[] = [];
    let results: Match[] = [];
    if (club && view !== "leagues") {
      fixtures = await db.select().from(S.matches).where(
        and(eq(S.matches.status, "scheduled"), or(eq(S.matches.homeClubId, club.id), eq(S.matches.awayClubId, club.id)))
      ).orderBy(S.matches.round, S.matches.id).limit(30);
      results = await db.select().from(S.matches).where(
        and(eq(S.matches.status, "played"), or(eq(S.matches.homeClubId, club.id), eq(S.matches.awayClubId, club.id)))
      ).orderBy(desc(S.matches.playedAt)).limit(30);
    }
    // all scheduled (for simulate round preview / admin)
    const allScheduled = await db.select({ c: sql<number>`count(*)` }).from(S.matches).where(eq(S.matches.status, "scheduled"));
    const minRound = await db.select({ r: sql<number>`min(${S.matches.round})` }).from(S.matches).where(eq(S.matches.status, "scheduled"));

    // leagues + tables
    const leagues = await db.select().from(S.leagues);
    let tables: Record<number, unknown[]> = {};
    for (const l of leagues) {
      if (l.type !== "league") continue;
      const rows = await db.select().from(S.standings).where(eq(S.standings.leagueId, l.id)).orderBy(sql`${S.standings.points} DESC, (${S.standings.gf} - ${S.standings.ga}) DESC, ${S.standings.gf} DESC`);
      tables[l.id] = rows.map((r, i) => {
        const c = clubById.get(r.clubId);
        return { ...r, pos: i + 1, club: c ? { id: c.id, faName: c.faName, shortName: c.shortName, color1: c.color1, color2: c.color2 } : null };
      });
    }
    // cup matches
    const cupMatches = await withClubs(
      (await db.select().from(S.matches).where(eq(S.matches.competition, "cup")).orderBy(S.matches.round, S.matches.id).limit(40))
    );
    // top scorers
    const scorers = await db.select().from(S.players).orderBy(sql`${S.players.goals} DESC`).limit(10);

    let myLeague = null;
    if (club) {
      myLeague = leagues.find((l) => l.name === club.league) ?? null;
    }

    return Response.json({
      fixtures: await withClubs(fixtures),
      results: await withClubs(results),
      leagues,
      tables,
      cupMatches,
      scorers,
      myLeague,
      scheduledCount: Number(allScheduled[0]?.c ?? 0),
      minRound: Number(minRound[0]?.r ?? 0),
      seasonComplete: Number(allScheduled[0]?.c ?? 0) === 0,
    });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();
    const club = await getUserClub(user);
    const body = await req.json().catch(() => ({}));
    const action = body.action as string;

    // ---- PLAY single match ----
    if (action === "play") {
      if (!club) return Response.json({ error: "باشگاهی انتخاب نشده" }, { status: 400 });
      const matchId = Number(body.matchId);
      const m = (await db.select().from(S.matches).where(eq(S.matches.id, matchId)).limit(1))[0];
      if (!m) return Response.json({ error: "مسابقه یافت نشد" }, { status: 404 });
      if (m.status === "played") return Response.json({ error: "این مسابقه قبلاً برگزار شده" }, { status: 400 });
      if (m.homeClubId !== club.id && m.awayClubId !== club.id && !user.isAdmin) {
        return Response.json({ error: "این مسابقه شما نیست" }, { status: 403 });
      }
      const report = await playMatch(m);
      const updated = (await db.select().from(S.matches).where(eq(S.matches.id, matchId)).limit(1))[0];
      const home = (await db.select().from(S.clubs).where(eq(S.clubs.id, m.homeClubId)).limit(1))[0];
      const away = (await db.select().from(S.clubs).where(eq(S.clubs.id, m.awayClubId)).limit(1))[0];
      return Response.json({ ok: true, match: { ...updated, home, away }, report });
    }

    // ---- SIMULATE ROUND (earliest scheduled round, batched) ----
    if (action === "simulate-round") {
      const limit = Math.min(400, Math.max(20, Number(body.limit) || 150));
      const minR = await db.select({ r: sql<number>`min(${S.matches.round})` }).from(S.matches).where(eq(S.matches.status, "scheduled"));
      const round = Number(minR[0]?.r ?? 0);
      if (!round) return Response.json({ error: "مسابقه‌ای برای شبیه‌سازی نیست" }, { status: 400 });
      const list = await db.select().from(S.matches).where(and(eq(S.matches.status, "scheduled"), eq(S.matches.round, round))).limit(limit);
      let played = 0;
      let skippedMine = 0;
      for (const m of list) {
        if (club && (m.homeClubId === club.id || m.awayClubId === club.id)) { skippedMine++; continue; }
        await playMatch(m);
        played++;
      }
      const left = await db.select({ c: sql<number>`count(*)` }).from(S.matches).where(and(eq(S.matches.status, "scheduled"), eq(S.matches.round, round)));
      return Response.json({ ok: true, round, played, skippedMine, remaining: Number(left[0]?.c ?? 0) });
    }

    // ---- SIMULATE ALL (admin, batched) ----
    if (action === "simulate-all") {
      if (!user.isAdmin) return Response.json({ error: "فقط مدیر" }, { status: 403 });
      const limit = Math.min(600, Math.max(50, Number(body.limit) || 300));
      const list = await db.select().from(S.matches).where(eq(S.matches.status, "scheduled")).orderBy(S.matches.round).limit(limit);
      let n = 0;
      for (const m of list) {
        await playMatch(m);
        n++;
      }
      const left = await db.select({ c: sql<number>`count(*)` }).from(S.matches).where(eq(S.matches.status, "scheduled"));
      return Response.json({ ok: true, played: n, remaining: Number(left[0]?.c ?? 0) });
    }

    // ---- FRIENDLY ----
    if (action === "friendly") {
      if (!club) return Response.json({ error: "باشگاهی انتخاب نشده" }, { status: 400 });
      const oppId = Number(body.opponentClubId);
      if (!oppId || oppId === club.id) return Response.json({ error: "حریف نامعتبر" }, { status: 400 });
      const opp = (await db.select().from(S.clubs).where(eq(S.clubs.id, oppId)).limit(1))[0];
      if (!opp) return Response.json({ error: "حریف یافت نشد" }, { status: 404 });
      const season = await getActiveSeason();
      const ins = await db.insert(S.matches).values({
        seasonId: season?.id ?? 1,
        round: 99,
        roundName: "دوستانه",
        competition: "friendly",
        competitionFa: "دوستانه",
        homeClubId: club.id,
        awayClubId: oppId,
        status: "scheduled",
        scheduledAt: new Date(),
      }).returning();
      const m = ins[0];
      const report = await playMatch(m);
      const updated = (await db.select().from(S.matches).where(eq(S.matches.id, m.id)).limit(1))[0];
      return Response.json({ ok: true, match: { ...updated, home: club, away: opp }, report });
    }

    return Response.json({ error: "عملیات نامشخص" }, { status: 400 });
  } catch (e) {
    console.error("match error", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

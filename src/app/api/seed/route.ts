import { eq, and, sql } from "drizzle-orm";
import { db } from "@/db";
import * as S from "@/db/schema";
import { CLUBS, SQUADS, FREE_AGENTS, NATIONALITY_FA, positionGroupOf, type PlayerSeed, type ClubSeed } from "@/lib/seed-data";
import { LEAGUES30, CLUB_META, STAR_SQUADS, resolveName, normName, shortFor, clubDefaults, buildPlaceholderSquad, hashStr } from "@/lib/leagues30";
import { marketValueFor, wageFor, type SkillSet } from "@/lib/game-utils";

export const dynamic = "force-dynamic";

// ---------- deterministic PRNG ----------
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function genSkills(pos: string, overall: number, seed: number): SkillSet {
  const rnd = mulberry32(seed * 7919 + overall * 131);
  const v = (base: number, spread = 8) =>
    Math.max(35, Math.min(99, Math.round(base + (rnd() * 2 - 1) * spread)));
  const g = positionGroupOf(pos);
  if (g === "GK") {
    return {
      goalkeeping: v(overall + 2, 4), passing: v(overall - 12), dribbling: v(overall - 18),
      defending: v(overall - 20), physical: v(overall - 4), pace: v(overall - 16),
      shooting: v(overall - 25), stamina: v(overall - 8), vision: v(overall - 10), heading: v(overall - 15),
    };
  }
  if (g === "DEF") {
    const wide = pos === "RB" || pos === "LB";
    return {
      defending: v(overall + 2, 4), physical: v(overall + 1, 5), heading: v(overall, 6),
      pace: v(overall - (wide ? 2 : 6)), passing: v(overall - 5), stamina: v(overall - 2, 5),
      dribbling: v(overall - 8), shooting: v(overall - 14), vision: v(overall - 8),
      goalkeeping: v(35, 8),
    };
  }
  if (g === "MID") {
    const dm = pos === "CDM";
    return {
      passing: v(overall + 2, 4), vision: v(overall + 1, 5), stamina: v(overall + 1, 5),
      dribbling: v(overall - 2, 5), defending: v(overall - (dm ? -2 : 10)), physical: v(overall - 4),
      pace: v(overall - 3, 6), shooting: v(overall - (dm ? 12 : 6)), heading: v(overall - 8),
      goalkeeping: v(35, 8),
    };
  }
  const st = pos === "ST" || pos === "CF";
  return {
    shooting: v(overall + 2, 4), pace: v(overall + 1, 5), dribbling: v(overall + 1, 5),
    physical: v(overall - 2, 6), heading: v(overall - (st ? 2 : 6)), passing: v(overall - 5),
    vision: v(overall - 4), stamina: v(overall - 3, 5), defending: v(overall - 22),
    goalkeeping: v(35, 8),
  };
}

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

// ---------- club plan ----------
type PlannedClub = {
  key: string; // resolved canonical name
  name: string; faName: string; short: string;
  country: string; faCountry: string; league: string; faLeague: string;
  city: string; stadium: string; capacity: number;
  color1: string; color2: string; balanceM: number; fans: number; reputation: number;
  nat: string;
  real: PlayerSeed[]; // real players
  placeholders: PlayerSeed[]; // temporary, flagged
};

const DEFAULT_FAC = { stadium: 1, pitch: 1, lights: 1, vip: 1, shop: 1, training: 1, medical: 1, academy: 1 };

function buildPlan(): PlannedClub[] {
  const existingByName = new Map<string, ClubSeed>();
  for (const c of CLUBS) existingByName.set(normName(c.name), c);
  const taken = new Set<string>(CLUBS.map((c) => c.short));
  const plan: PlannedClub[] = [];
  for (const L of LEAGUES30) {
    for (const [rawName, fa, rep, cCountry, cFaCountry, cNat] of L.clubs) {
      const name = resolveName(rawName);
      const country = cCountry ?? L.country;
      const faCountry = cFaCountry ?? L.faCountry;
      const nat = cNat ?? L.nat;
      const ex = existingByName.get(normName(name));
      if (ex) {
        plan.push({
          key: normName(name), name: ex.name, faName: ex.faName, short: ex.short,
          country, faCountry, league: L.league, faLeague: L.faLeague,
          city: ex.city, stadium: ex.stadium, capacity: ex.capacity,
          color1: ex.color1, color2: ex.color2, balanceM: ex.balanceM, fans: ex.fans, reputation: ex.reputation,
          nat, real: SQUADS[ex.name] ?? [], placeholders: [],
        });
        continue;
      }
      const meta = CLUB_META[name] ?? {};
      const seed = hashStr(name);
      const def = clubDefaults(rep, seed);
      const short = meta.short && !taken.has(meta.short) ? meta.short : shortFor(name, taken);
      if (meta.short && !taken.has(meta.short)) taken.add(meta.short);
      const stars = STAR_SQUADS[name] ?? [];
      const need = Math.max(0, 16 - stars.length);
      plan.push({
        key: normName(name), name, faName: fa, short,
        country, faCountry, league: L.league, faLeague: L.faLeague,
        city: meta.city ?? L.capital, stadium: meta.stadium ?? `${name} Stadium`, capacity: meta.cap ?? def.cap,
        color1: meta.c1 ?? def.c1, color2: meta.c2 ?? def.c2,
        balanceM: meta.balM ?? def.balM, fans: meta.fans ?? def.fans, reputation: rep,
        nat, real: stars, placeholders: buildPlaceholderSquad(nat, rep, seed, need),
      });
    }
  }
  return plan;
}

function playerRow(s: PlayerSeed, clubId: number | null, clubName: string | null, seed: number, isPlaceholder: boolean) {
  const [nm, age, nat, pos, overall, num] = s;
  const group = positionGroupOf(pos);
  const value = marketValueFor(overall, age, group);
  const rnd = mulberry32(seed * 31 + 7);
  return {
    name: nm, age, nationality: nat, faNationality: NATIONALITY_FA[nat] ?? nat,
    position: pos, positionGroup: group, clubId, originalClub: clubName ?? "Free Agent",
    shirtNumber: num, overall, marketValue: value, wage: wageFor(overall, value),
    contractYears: 1 + Math.floor(rnd() * 5),
    releaseClause: Math.round(value * (1.6 + rnd())),
    fitness: 88 + Math.floor(rnd() * 13),
    morale: 60 + Math.floor(rnd() * 25),
    form: 60 + Math.floor(rnd() * 25),
    skills: genSkills(pos, overall, seed),
    isPlaceholder,
    photoHue: Math.floor(rnd() * 360),
  };
}

function powerOf(overalls: number[]): number {
  const sorted = [...overalls].sort((a, b) => b - a);
  const top11 = sorted.slice(0, 11);
  const next7 = sorted.slice(11, 18);
  const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 70);
  return Math.round(avg(top11) * 0.82 + avg(next7.length ? next7 : top11) * 0.18);
}

async function chunked<T>(rows: T[], size: number, fn: (slice: T[]) => Promise<unknown>) {
  for (let i = 0; i < rows.length; i += size) {
    await fn(rows.slice(i, i + size));
  }
}

// ---------- fresh full seed ----------
async function seedFresh() {
  const { buildAutoLineupFromSquad, facilitiesValue } = await import("@/lib/server");
  const plan = buildPlan();

  // clubs (compute value/power in memory)
  const clubRows = plan.map((c) => {
    const all = [...c.real, ...c.placeholders];
    const values = all.map(([nm, age, , pos, ov]) => marketValueFor(ov, age, positionGroupOf(pos)));
    const marketValue = values.reduce((a, b) => a + b, 0) + facilitiesValue(DEFAULT_FAC);
    const power = powerOf(all.map((s) => s[4]));
    return {
      name: c.name, faName: c.faName, shortName: c.short,
      country: c.country, faCountry: c.faCountry, league: c.league, faLeague: c.faLeague,
      city: c.city, stadium: c.stadium, capacity: c.capacity,
      color1: c.color1, color2: c.color2,
      balance: c.balanceM * 1_000_000, fans: c.fans, reputation: c.reputation,
      power, marketValue,
      sponsorWeekly: Math.round(c.balanceM * 9000),
      facilities: DEFAULT_FAC,
    };
  });
  const insertedClubs: { id: number; name: string }[] = [];
  await chunked(clubRows, 200, async (slice) => {
    const rows = await db.insert(S.clubs).values(slice).returning({ id: S.clubs.id, name: S.clubs.name });
    insertedClubs.push(...rows);
  });
  const idByName = new Map(insertedClubs.map((c) => [normName(c.name), c.id]));

  // players
  let seed = 1;
  const playerRows: ReturnType<typeof playerRow>[] = [];
  for (const c of plan) {
    const cid = idByName.get(c.key);
    if (!cid) continue;
    for (const s of c.real) playerRows.push(playerRow(s, cid, c.name, seed++, false));
    for (const s of c.placeholders) playerRows.push(playerRow(s, cid, c.name, seed++, true));
  }
  for (const s of FREE_AGENTS) playerRows.push(playerRow(s, null, null, seed++, false));
  const insertedPlayers: { id: number; clubId: number | null; position: string; overall: number; fitness: number; injuryDays: number; suspension: number }[] = [];
  await chunked(playerRows, 800, async (slice) => {
    const rows = await db.insert(S.players).values(slice).returning({
      id: S.players.id, clubId: S.players.clubId, position: S.players.position,
      overall: S.players.overall, fitness: S.players.fitness,
      injuryDays: S.players.injuryDays, suspension: S.players.suspension,
    });
    insertedPlayers.push(...rows);
  });

  // lineups
  const byClub = new Map<number, typeof insertedPlayers>();
  for (const p of insertedPlayers) {
    if (!p.clubId) continue;
    if (!byClub.has(p.clubId)) byClub.set(p.clubId, []);
    byClub.get(p.clubId)!.push(p);
  }
  const lineupRows = [...byClub.entries()].map(([clubId, squad]) => {
    const auto = buildAutoLineupFromSquad(squad, "4-3-3");
    return {
      clubId, formation: "4-3-3", starters: auto.starters, subs: auto.subs,
      captainId: auto.starters[0]?.playerId ?? null,
    };
  });
  await chunked(lineupRows, 200, async (slice) => {
    await db.insert(S.lineups).values(slice);
  });

  // season
  const end = new Date();
  end.setDate(end.getDate() + 30);
  const season = (await db.insert(S.seasons).values({ number: 1, name: "فصل ۱", status: "active", endDate: end, currentRound: 1 }).returning())[0];

  // leagues
  const leagueRows = LEAGUES30.map((l) => ({ name: l.league, faName: l.faLeague, country: l.faCountry, seasonId: season.id, type: "league", status: "active" }));
  const insertedLeagues = await db.insert(S.leagues).values(leagueRows).returning({ id: S.leagues.id, name: S.leagues.name });
  const cup = (await db.insert(S.leagues).values({ name: "Champions Cup", faName: "جام قهرمانان", country: "World", seasonId: season.id, type: "cup", status: "active" }).returning())[0];
  const lidByName = new Map(insertedLeagues.map((l) => [l.name, l.id]));

  // standings
  const standingRows = plan.map((c) => ({ leagueId: lidByName.get(c.league)!, clubId: idByName.get(c.key)! })).filter((r) => r.leagueId && r.clubId);
  await chunked(standingRows, 500, async (slice) => {
    await db.insert(S.standings).values(slice);
  });

  // fixtures
  const baseDate = new Date();
  const fixtureRows: {
    leagueId: number | null; seasonId: number; round: number; roundName: string;
    competition: string; competitionFa: string; homeClubId: number; awayClubId: number;
    status: string; scheduledAt: Date;
  }[] = [];
  for (const L of LEAGUES30) {
    const lid = lidByName.get(L.league)!;
    const ids = L.clubs.map(([n]) => idByName.get(normName(resolveName(n)))!).filter(Boolean);
    for (const f of roundRobin(ids)) {
      const d = new Date(baseDate);
      d.setDate(d.getDate() + (f.round - 1));
      d.setHours(18 + (f.home % 3), 0, 0, 0);
      fixtureRows.push({
        leagueId: lid, seasonId: season.id, round: f.round, roundName: `هفته ${f.round}`,
        competition: "league", competitionFa: L.faLeague,
        homeClubId: f.home, awayClubId: f.away, status: "scheduled", scheduledAt: d,
      });
    }
  }
  // cup R16: top 16 by reputation
  const ranked = [...plan].sort((a, b) => b.reputation - a.reputation).slice(0, 16);
  const cupIds = ranked.map((c) => idByName.get(c.key)!).filter(Boolean);
  for (let i = cupIds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cupIds[i], cupIds[j]] = [cupIds[j], cupIds[i]];
  }
  for (let i = 0; i + 1 < cupIds.length; i += 2) {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + 30);
    fixtureRows.push({
      leagueId: cup.id, seasonId: season.id, round: 60, roundName: "یک‌هشتم نهایی",
      competition: "cup", competitionFa: "جام قهرمانان",
      homeClubId: cupIds[i], awayClubId: cupIds[i + 1], status: "scheduled", scheduledAt: d,
    });
  }
  await chunked(fixtureRows, 1500, async (slice) => {
    await db.insert(S.matches).values(slice);
  });

  await ensureExtras();
  return counts();
}

// ---------- shared extras (products, news, listings, free agents) ----------
async function ensureExtras() {
  const prodCount = await db.select({ c: sql<number>`count(*)` }).from(S.products);
  if (Number(prodCount[0]?.c ?? 0) === 0) {
    await db.insert(S.products).values([
      { name: "VIP 7 days", faName: "اشتراک VIP هفتگی", description: "۷ روز امکانات ویژه، پاداش بیشتر و نشان VIP", price: 300, kind: "vip", payload: { days: 7 } },
      { name: "VIP 30 days", faName: "اشتراک VIP ماهانه", description: "۳۰ روز امکانات ویژه و پاداش دوبرابر روزانه", price: 900, kind: "vip", payload: { days: 30 } },
      { name: "Crimson Theme", faName: "تم زرشکی", description: "تم گرافیکی زرشکی برای مینی‌اپ", price: 150, kind: "theme", payload: { theme: "crimson" } },
      { name: "Gold Theme", faName: "تم طلایی", description: "تم گرافیکی طلایی لوکس", price: 200, kind: "theme", payload: { theme: "gold" } },
      { name: "Midnight Theme", faName: "تم شبانه", description: "تم تیره میدنایت", price: 150, kind: "theme", payload: { theme: "midnight" } },
      { name: "Gold Frame", faName: "قاب طلایی پروفایل", description: "قاب طلایی دور عکس پروفایل", price: 200, kind: "frame", payload: { frame: "gold" } },
      { name: "Diamond Frame", faName: "قاب الماسی پروفایل", description: "قاب الماسی ویژه", price: 400, kind: "frame", payload: { frame: "diamond" } },
      { name: "Pro Analytics", faName: "آمار پیشرفته", description: "گزارش‌های تحلیلی دقیق مسابقات و بازیکنان", price: 250, kind: "analytics", payload: {} },
      { name: "Star Badge", faName: "نشان ستاره", description: "نشان افتخار ستاره در پروفایل", price: 100, kind: "badge", payload: { title: "⭐ ستاره" } },
      { name: "Champion Badge", faName: "نشان قهرمان", description: "نشان افتخار قهرمان در پروفایل", price: 150, kind: "badge", payload: { title: "🏆 قهرمان" } },
    ]);
  }
  const newsCount = await db.select({ c: sql<number>`count(*)` }).from(S.news);
  if (Number(newsCount[0]?.c ?? 0) === 0) {
    await db.insert(S.news).values([
      { title: "به CareerLeague1 خوش آمدید! ⚽", body: "۳۰ لیگ معروف جهان با ۴۸۸ باشگاه واقعی در بازی است! باشگاهت را انتخاب کن و قهرمان جهان شو.", tag: "welcome" },
      { title: "راهنمای شروع سریع 🚀", body: "۱) یک باشگاه انتخاب کن ۲) ترکیب تیم را بررسی کن ۳) مسابقه بعدی را انجام بده ۴) در بازار نقل‌وانتقالات تقویت شو.", tag: "guide" },
      { title: "جام قهرمانان 🏆", body: "۱۶ تیم برتر در جام قهرمانان رقابت می‌کنند. بازی‌های حذفی تک‌بازی برگزار می‌شود.", tag: "cup" },
    ]);
  }
  // market listings (only real non-GK players 72-84, spread across clubs)
  const listingCount = await db.select({ c: sql<number>`count(*)` }).from(S.transfers).where(eq(S.transfers.status, "active"));
  if (Number(listingCount[0]?.c ?? 0) === 0) {
    const candidates = await db
      .select()
      .from(S.players)
      .where(sql`${S.players.overall} BETWEEN 72 AND 84 AND ${S.players.clubId} IS NOT NULL AND ${S.players.isYouth} = false AND ${S.players.isPlaceholder} = false AND ${S.players.position} != 'GK'`)
      .limit(500);
    candidates.sort(() => Math.random() - 0.5);
    const seen = new Set<number>();
    let added = 0;
    for (const p of candidates) {
      if (added >= 24) break;
      if (p.clubId == null || seen.has(p.clubId)) continue;
      seen.add(p.clubId);
      added++;
      const asking = Math.round(p.marketValue * 1.25);
      await db.insert(S.transfers).values({ playerId: p.id, fromClubId: p.clubId, type: "sale", askingPrice: asking });
      await db.update(S.players).set({ isTransferListed: true, askingPrice: asking }).where(eq(S.players.id, p.id));
    }
  }
  // free agents top-up
  const faCount = await db.select({ c: sql<number>`count(*)` }).from(S.players).where(sql`${S.players.clubId} IS NULL AND ${S.players.isYouth} = false`);
  if (Number(faCount[0]?.c ?? 0) === 0) {
    let seed = Math.floor(Math.random() * 100000);
    await db.insert(S.players).values(FREE_AGENTS.map((s) => playerRow(s, null, null, seed++, false)));
  }
}

// ---------- non-destructive expand to 30 leagues ----------
async function expand30() {
  const { buildAutoLineupFromSquad, facilitiesValue, getActiveSeason } = await import("@/lib/server");
  const plan = buildPlan();
  const season = await getActiveSeason();
  if (!season) throw new Error("فصل فعالی وجود ندارد — ابتدا سید تازه انجام دهید");
  const seasonId = season.id;

  const existing = await db.select().from(S.clubs);
  const existByKey = new Map(existing.map((c) => [normName(c.name), c]));
  const taken = new Set(existing.map((c) => c.shortName));

  // ensure league rows
  const allLeagues = await db.select().from(S.leagues).where(eq(S.leagues.seasonId, seasonId));
  const lidByName = new Map(allLeagues.map((l) => [l.name, l.id]));
  for (const L of LEAGUES30) {
    if (!lidByName.has(L.league)) {
      const ins = await db.insert(S.leagues).values({ name: L.league, faName: L.faLeague, country: L.faCountry, seasonId, type: "league", status: "active" }).returning({ id: S.leagues.id });
      lidByName.set(L.league, ins[0].id);
    }
  }

  // migrate existing clubs' league fields + ensure standings
  const migrated: string[] = [];
  for (const c of plan) {
    const ex = existByKey.get(c.key);
    if (!ex) continue;
    if (ex.league !== c.league || ex.country !== c.country) {
      await db.update(S.clubs).set({ league: c.league, faLeague: c.faLeague, country: c.country, faCountry: c.faCountry }).where(eq(S.clubs.id, ex.id));
      migrated.push(c.faName);
    }
    const lid = lidByName.get(c.league)!;
    const st = await db.select().from(S.standings).where(and(eq(S.standings.leagueId, lid), eq(S.standings.clubId, ex.id))).limit(1);
    if (!st[0]) await db.insert(S.standings).values({ leagueId: lid, clubId: ex.id });
  }

  // legacy World League cleanup (scheduled only)
  const legacy = allLeagues.find((l) => l.name === "World League");
  if (legacy) {
    await db.execute(sql`DELETE FROM matches WHERE league_id = ${legacy.id} AND status = 'scheduled'`);
    await db.execute(sql`DELETE FROM standings WHERE league_id = ${legacy.id}`);
    await db.execute(sql`DELETE FROM leagues WHERE id = ${legacy.id}`);
  }

  // insert missing clubs
  const missing = plan.filter((c) => !existByKey.has(c.key));
  // fix shorts collisions
  for (const c of missing) {
    if (taken.has(c.short)) c.short = shortFor(c.name, taken);
    else taken.add(c.short);
  }
  const clubRows = missing.map((c) => {
    const all = [...c.real, ...c.placeholders];
    const values = all.map(([, age, , pos, ov]) => marketValueFor(ov, age, positionGroupOf(pos)));
    const marketValue = values.reduce((a, b) => a + b, 0) + facilitiesValue(DEFAULT_FAC);
    return {
      name: c.name, faName: c.faName, shortName: c.short,
      country: c.country, faCountry: c.faCountry, league: c.league, faLeague: c.faLeague,
      city: c.city, stadium: c.stadium, capacity: c.capacity,
      color1: c.color1, color2: c.color2,
      balance: c.balanceM * 1_000_000, fans: c.fans, reputation: c.reputation,
      power: powerOf(all.map((s) => s[4])), marketValue,
      sponsorWeekly: Math.round(c.balanceM * 9000),
      facilities: DEFAULT_FAC,
    };
  });
  const idByKey = new Map<string, number>(existing.map((c) => [normName(c.name), c.id]));
  await chunked(clubRows, 200, async (slice) => {
    const rows = await db.insert(S.clubs).values(slice).returning({ id: S.clubs.id, name: S.clubs.name });
    for (const r of rows) idByKey.set(normName(r.name), r.id);
  });

  // players for new clubs
  let seed = Math.floor(Math.random() * 100000) + 1;
  const playerRows: ReturnType<typeof playerRow>[] = [];
  for (const c of missing) {
    const cid = idByKey.get(c.key);
    if (!cid) continue;
    for (const s of c.real) playerRows.push(playerRow(s, cid, c.name, seed++, false));
    for (const s of c.placeholders) playerRows.push(playerRow(s, cid, c.name, seed++, true));
  }
  const inserted: { id: number; clubId: number | null; position: string; overall: number; fitness: number; injuryDays: number; suspension: number }[] = [];
  await chunked(playerRows, 800, async (slice) => {
    const rows = await db.insert(S.players).values(slice).returning({
      id: S.players.id, clubId: S.players.clubId, position: S.players.position,
      overall: S.players.overall, fitness: S.players.fitness,
      injuryDays: S.players.injuryDays, suspension: S.players.suspension,
    });
    inserted.push(...rows);
  });

  // lineups + standings for new clubs
  const byClub = new Map<number, typeof inserted>();
  for (const p of inserted) {
    if (!p.clubId) continue;
    if (!byClub.has(p.clubId)) byClub.set(p.clubId, []);
    byClub.get(p.clubId)!.push(p);
  }
  const lineupRows = [...byClub.entries()].map(([clubId, squad]) => {
    const auto = buildAutoLineupFromSquad(squad, "4-3-3");
    return { clubId, formation: "4-3-3", starters: auto.starters, subs: auto.subs, captainId: auto.starters[0]?.playerId ?? null };
  });
  await chunked(lineupRows, 200, async (slice) => {
    await db.insert(S.lineups).values(slice);
  });
  const keyById = new Map<number, string>();
  for (const c of missing) {
    const id = idByKey.get(c.key);
    if (id) keyById.set(id, c.league);
  }
  const standingRows: { leagueId: number; clubId: number }[] = [];
  for (const [clubId, leagueName] of keyById) {
    const lid = lidByName.get(leagueName);
    if (lid) standingRows.push({ leagueId: lid, clubId });
  }
  await chunked(standingRows, 500, async (slice) => {
    await db.insert(S.standings).values(slice);
  });

  // fixtures for leagues that have none this season
  let addedFixtures = 0;
  const baseDate = new Date();
  for (const L of LEAGUES30) {
    const lid = lidByName.get(L.league)!;
    const cnt = await db.select({ c: sql<number>`count(*)` }).from(S.matches).where(and(eq(S.matches.leagueId, lid), eq(S.matches.seasonId, seasonId)));
    if (Number(cnt[0]?.c ?? 0) > 0) continue;
    const ids = L.clubs.map(([n]) => idByKey.get(normName(resolveName(n)))!).filter(Boolean);
    const rows = roundRobin(ids).map((f) => {
      const d = new Date(baseDate);
      d.setDate(d.getDate() + (f.round - 1));
      d.setHours(18 + (f.home % 3), 0, 0, 0);
      return {
        leagueId: lid, seasonId, round: f.round, roundName: `هفته ${f.round}`,
        competition: "league", competitionFa: L.faLeague,
        homeClubId: f.home, awayClubId: f.away, status: "scheduled", scheduledAt: d,
      };
    });
    await chunked(rows, 1500, async (slice) => {
      await db.insert(S.matches).values(slice);
    });
    addedFixtures += rows.length;
  }

  await ensureExtras();
  await db.insert(S.news).values({
    title: "🌍 بانک لیگ‌ها به ۳۰ لیگ گسترش یافت!",
    body: `۴۸۸ باشگاه از ۳۰ لیگ معروف جهان حالا در CareerLeague1 هستند. ${missing.length} باشگاه جدید اضافه شد!`,
    tag: "league",
  });
  return { addedClubs: missing.length, addedPlayers: playerRows.length, addedFixtures, migrated, ...(await counts()) };
}

async function counts() {
  const clubs = await db.select({ c: sql<number>`count(*)` }).from(S.clubs);
  const players = await db.select({ c: sql<number>`count(*)` }).from(S.players);
  const matches = await db.select({ c: sql<number>`count(*)` }).from(S.matches);
  const leagues = await db.select({ c: sql<number>`count(*)` }).from(S.leagues);
  return {
    clubs: Number(clubs[0]?.c ?? 0),
    players: Number(players[0]?.c ?? 0),
    matches: Number(matches[0]?.c ?? 0),
    leagues: Number(leagues[0]?.c ?? 0),
  };
}

export async function GET() {
  try {
    const users = await db.select({ c: sql<number>`count(*)` }).from(S.users);
    const c = await counts();
    return Response.json({ seeded: c.clubs > 0, ...c, users: Number(users[0]?.c ?? 0) });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const url = new URL(req.url);
    const force = url.searchParams.get("force") === "1";
    const body = await req.json().catch(() => ({} as { mode?: string }));
    const existing = await db.select({ c: sql<number>`count(*)` }).from(S.clubs);

    if (force) {
      await db.execute(sql`TRUNCATE matches, standings, leagues, seasons, transfers, transfer_offers, transfer_history, transactions, lineups, players, clubs, notifications, news, products, purchases, staff, messages, challenges, daily_rewards, scouts RESTART IDENTITY CASCADE`);
      await db.update(S.users).set({ clubId: null });
      const c = await seedFresh();
      return Response.json({ ok: true, mode: "fresh", ...c });
    }
    if (Number(existing[0]?.c ?? 0) > 0) {
      // non-destructive expand (default) — keeps managers, clubs, season
      const r = await expand30();
      return Response.json({ ok: true, mode: "expand", ...r });
    }
    const c = await seedFresh();
    return Response.json({ ok: true, mode: "fresh", ...c });
  } catch (e) {
    console.error("seed error", e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

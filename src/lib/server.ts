import { eq, and, sql } from "drizzle-orm";
import { db } from "@/db";
import * as S from "@/db/schema";
import { formationSlots, positionPenalty, facilityCost } from "./game-utils";

export type SessionUser = typeof S.users.$inferSelect;
export type Club = typeof S.clubs.$inferSelect;
export type Player = typeof S.players.$inferSelect;

export async function getSessionUser(req: Request): Promise<SessionUser | null> {
  const id = req.headers.get("x-user-id");
  if (!id) return null;
  const rows = await db.select().from(S.users).where(eq(S.users.id, Number(id))).limit(1);
  return rows[0] ?? null;
}

export function unauthorized() {
  return Response.json({ error: "ابتدا وارد بازی شوید" }, { status: 401 });
}

export async function getUserClub(user: SessionUser): Promise<Club | null> {
  if (!user.clubId) return null;
  const rows = await db.select().from(S.clubs).where(eq(S.clubs.id, user.clubId)).limit(1);
  return rows[0] ?? null;
}

export async function getClubPlayers(clubId: number): Promise<Player[]> {
  return db.select().from(S.players).where(eq(S.players.clubId, clubId));
}

export async function getLineup(clubId: number) {
  const rows = await db.select().from(S.lineups).where(eq(S.lineups.clubId, clubId)).limit(1);
  return rows[0] ?? null;
}

// ---- Auto lineup: best 11 by overall + position fit ----
export type SquadLite = { id: number; position: string; overall: number; fitness: number; injuryDays: number; suspension: number };

export function buildAutoLineupFromSquad(
  squad: SquadLite[],
  formation = "4-3-3"
): { starters: { slot: number; playerId: number; pos: string; x: number; y: number }[]; subs: number[]; missing: number; squadSize: number } {
  const available = squad.filter((p) => p.injuryDays <= 0 && p.suspension <= 0);
  const pool = available.length >= 11 ? available : squad;
  const slots = formationSlots(formation);
  const used = new Set<number>();
  const starters: { slot: number; playerId: number; pos: string; x: number; y: number }[] = [];
  // GK first
  const gks = pool.filter((p) => p.position === "GK").sort((a, b) => b.overall - a.overall);
  const gkSlotIdx = slots.findIndex((s) => s.pos === "GK");
  if (gks.length > 0 && gkSlotIdx >= 0) {
    const gk = gks[0];
    used.add(gk.id);
    starters.push({ slot: gkSlotIdx, playerId: gk.id, pos: "GK", x: slots[gkSlotIdx].x, y: slots[gkSlotIdx].y });
  }
  // other slots: pick best fit (overall - penalty)
  slots.forEach((sl, idx) => {
    if (sl.pos === "GK") return;
    let best: SquadLite | null = null;
    let bestScore = -999;
    for (const p of pool) {
      if (used.has(p.id) || p.position === "GK") continue;
      const score = p.overall - positionPenalty(p.position, sl.pos) + p.fitness / 100;
      if (score > bestScore) {
        bestScore = score;
        best = p;
      }
    }
    if (best) {
      used.add(best.id);
      starters.push({ slot: idx, playerId: best.id, pos: sl.pos, x: sl.x, y: sl.y });
    }
  });
  starters.sort((a, b) => a.slot - b.slot);
  // subs: best 7 remaining
  const remaining = pool.filter((p) => !used.has(p.id)).sort((a, b) => b.overall - a.overall);
  const subs = remaining.slice(0, 7).map((p) => p.id);
  const missing = 11 - starters.length;
  return { starters, subs, missing, squadSize: squad.length };
}

export async function buildAutoLineup(clubId: number, formation = "4-3-3") {
  const squad = await getClubPlayers(clubId);
  return buildAutoLineupFromSquad(squad, formation);
}

export async function ensureLineup(clubId: number) {
  let lineup = await getLineup(clubId);
  if (!lineup || !Array.isArray(lineup.starters) || (lineup.starters as unknown[]).length === 0) {
    const auto = await buildAutoLineup(clubId, lineup?.formation ?? "4-3-3");
    const captainId = auto.starters.length > 0 ? auto.starters[0].playerId : null;
    if (!lineup) {
      const ins = await db
        .insert(S.lineups)
        .values({
          clubId,
          formation: "4-3-3",
          starters: auto.starters,
          subs: auto.subs,
          captainId,
        })
        .returning();
      lineup = ins[0];
    } else {
      const upd = await db
        .update(S.lineups)
        .set({ starters: auto.starters, subs: auto.subs, captainId, updatedAt: new Date() })
        .where(eq(S.lineups.clubId, clubId))
        .returning();
      lineup = upd[0];
    }
  }
  return lineup;
}

// ---- Club value & power ----
export function facilitiesValue(fac: Record<string, number>): number {
  let total = 5000000; // base infrastructure
  for (const [type, level] of Object.entries(fac)) {
    for (let l = 1; l <= (level ?? 1); l++) {
      total += Math.round(facilityCost(type, l) * 0.6);
    }
  }
  return total;
}

export async function recomputeClub(clubId: number) {
  const squad = await getClubPlayers(clubId);
  const rows = await db.select().from(S.clubs).where(eq(S.clubs.id, clubId)).limit(1);
  const club = rows[0];
  if (!club) return null;
  const playersValue = squad.reduce((a, p) => a + (p.marketValue ?? 0), 0);
  const fac = (club.facilities as Record<string, number>) ?? {};
  const assetsValue = facilitiesValue(fac);
  const marketValue = playersValue + assetsValue;
  // power: avg of best 11 overall * 0.8 + avg next 7 * 0.2
  const sorted = [...squad].sort((a, b) => b.overall - a.overall);
  const top11 = sorted.slice(0, 11);
  const next7 = sorted.slice(11, 18);
  const avg = (arr: Player[]) => (arr.length ? arr.reduce((a, p) => a + p.overall, 0) / arr.length : 70);
  const power = Math.round(avg(top11) * 0.82 + avg(next7.length ? next7 : top11) * 0.18);
  await db
    .update(S.clubs)
    .set({ marketValue, power, updatedAt: new Date() })
    .where(eq(S.clubs.id, clubId));
  return { marketValue, power };
}

export async function addTransaction(
  clubId: number,
  kind: "income" | "expense",
  category: string,
  amount: number,
  description: string
) {
  const rows = await db.select().from(S.clubs).where(eq(S.clubs.id, clubId)).limit(1);
  const club = rows[0];
  if (!club) return null;
  const next = kind === "income" ? club.balance + amount : club.balance - amount;
  await db.update(S.clubs).set({ balance: next, updatedAt: new Date() }).where(eq(S.clubs.id, clubId));
  await db.insert(S.transactions).values({
    clubId,
    kind,
    category,
    amount,
    balanceAfter: next,
    description,
  });
  return next;
}

export async function notify(
  userId: number | null,
  clubId: number | null,
  title: string,
  body: string,
  type = "info",
  icon = "📌"
) {
  await db.insert(S.notifications).values({ userId, clubId, title, body, type, icon });
}

export async function notifyClubManagers(clubId: number, title: string, body: string, type = "info", icon = "📌") {
  const managers = await db.select().from(S.users).where(eq(S.users.clubId, clubId));
  for (const m of managers) {
    await notify(m.id, clubId, title, body, type, icon);
  }
}

export async function getActiveSeason() {
  const rows = await db.select().from(S.seasons).where(eq(S.seasons.status, "active")).limit(1);
  if (rows[0]) return rows[0];
  const all = await db.select().from(S.seasons).limit(1);
  return all[0] ?? null;
}

export function weeklyWages(squad: Player[]): number {
  return squad.reduce((a, p) => a + p.wage, 0);
}

// Global rank of club by points then power
export async function clubWorldRank(clubId: number): Promise<number> {
  const all = await db
    .select({ id: S.clubs.id, points: S.clubs.points, power: S.clubs.power })
    .from(S.clubs)
    .orderBy(sql`${S.clubs.points} DESC, ${S.clubs.power} DESC`);
  const idx = all.findIndex((c) => c.id === clubId);
  return idx >= 0 ? idx + 1 : all.length;
}

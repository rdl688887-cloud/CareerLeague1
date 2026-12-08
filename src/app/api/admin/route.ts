import { eq, sql, desc } from "drizzle-orm";
import { db } from "@/db";
import * as S from "@/db/schema";
import { getSessionUser, unauthorized, addTransaction, notify, recomputeClub } from "@/lib/server";
import { finishSeason } from "@/lib/season";
import { playMatch } from "../matches/route";

export const dynamic = "force-dynamic";

async function requireAdmin(req: Request) {
  const user = await getSessionUser(req);
  if (!user) return { error: unauthorized() };
  if (!user.isAdmin) return { error: Response.json({ error: "دسترسی مدیر لازم است" }, { status: 403 }) };
  return { user };
}

export async function GET(req: Request) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  try {
    const url = new URL(req.url);
    const resource = url.searchParams.get("resource") ?? "overview";
    const search = (url.searchParams.get("search") ?? "").toLowerCase();

    if (resource === "overview") {
      const users = await db.select({ c: sql<number>`count(*)` }).from(S.users);
      const clubs = await db.select().from(S.clubs);
      const players = await db.select({ c: sql<number>`count(*)` }).from(S.players);
      const sched = await db.select({ c: sql<number>`count(*)` }).from(S.matches).where(eq(S.matches.status, "scheduled"));
      const played = await db.select({ c: sql<number>`count(*)` }).from(S.matches).where(eq(S.matches.status, "played"));
      const offers = await db.select({ c: sql<number>`count(*)` }).from(S.transferOffers).where(eq(S.transferOffers.status, "pending"));
      const vol = await db.select({ s: sql<number>`coalesce(sum(abs(${S.transactions.amount})),0)` }).from(S.transactions);
      return Response.json({
        users: Number(users[0]?.c ?? 0),
        clubs: clubs.length,
        owned: clubs.filter((c) => c.ownerId).length,
        players: Number(players[0]?.c ?? 0),
        scheduled: Number(sched[0]?.c ?? 0),
        played: Number(played[0]?.c ?? 0),
        pendingOffers: Number(offers[0]?.c ?? 0),
        volume: Number(vol[0]?.s ?? 0),
      });
    }

    if (resource === "users") {
      let users = await db.select().from(S.users).orderBy(desc(S.users.lastActive)).limit(200);
      if (search) users = users.filter((u) => (u.firstName + u.username + u.telegramId).toLowerCase().includes(search));
      const clubs = await db.select().from(S.clubs);
      const byId = new Map(clubs.map((c) => [c.id, c]));
      return Response.json({ users: users.map((u) => ({ ...u, clubName: u.clubId ? byId.get(u.clubId)?.faName ?? "" : "" })) });
    }

    if (resource === "clubs") {
      let clubs = await db.select().from(S.clubs).orderBy(desc(S.clubs.power)).limit(60);
      if (search) clubs = clubs.filter((c) => (c.name + c.faName).toLowerCase().includes(search));
      const users = await db.select().from(S.users);
      const byId = new Map(users.map((u) => [u.id, u]));
      return Response.json({ clubs: clubs.map((c) => ({ ...c, ownerName: c.ownerId ? byId.get(c.ownerId)?.firstName ?? "" : "" })) });
    }

    if (resource === "players") {
      let players = await db.select().from(S.players).orderBy(desc(S.players.overall)).limit(300);
      if (search) players = players.filter((p) => p.name.toLowerCase().includes(search));
      else players = players.slice(0, 60);
      const clubs = await db.select().from(S.clubs);
      const byId = new Map(clubs.map((c) => [c.id, c]));
      return Response.json({ players: players.map((p) => ({ ...p, clubName: p.clubId ? byId.get(p.clubId)?.faName ?? "آزاد" : p.isYouth ? "آکادمی" : "آزاد" })) });
    }

    if (resource === "matches") {
      const played = await db.select().from(S.matches).where(eq(S.matches.status, "played")).orderBy(desc(S.matches.playedAt)).limit(20);
      const sched = await db.select().from(S.matches).where(eq(S.matches.status, "scheduled")).orderBy(S.matches.round).limit(20);
      const clubs = await db.select().from(S.clubs);
      const byId = new Map(clubs.map((c) => [c.id, c]));
      const enrich = (list: typeof played) => list.map((m) => ({
        ...m, report: undefined,
        homeName: byId.get(m.homeClubId)?.faName, awayName: byId.get(m.awayClubId)?.faName,
      }));
      return Response.json({ played: enrich(played), scheduled: enrich(sched) });
    }

    if (resource === "economy") {
      const tx = await db.select().from(S.transactions).orderBy(desc(S.transactions.id)).limit(40);
      const clubs = await db.select().from(S.clubs);
      const byId = new Map(clubs.map((c) => [c.id, c]));
      return Response.json({ transactions: tx.map((t) => ({ ...t, clubName: byId.get(t.clubId)?.faName })) });
    }

    if (resource === "transfers") {
      const listings = await db.select().from(S.transfers).orderBy(desc(S.transfers.id)).limit(30);
      const offers = await db.select().from(S.transferOffers).orderBy(desc(S.transferOffers.id)).limit(30);
      const history = await db.select().from(S.transferHistory).orderBy(desc(S.transferHistory.id)).limit(30);
      return Response.json({ listings, offers, history });
    }

    return Response.json({ error: "resource?" }, { status: 400 });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  try {
    const body = await req.json().catch(() => ({}));
    const action = body.action as string;

    // ---- users ----
    if (action === "block") {
      await db.update(S.users).set({ isBlocked: true }).where(eq(S.users.id, Number(body.userId)));
      return Response.json({ ok: true });
    }
    if (action === "unblock") {
      await db.update(S.users).set({ isBlocked: false }).where(eq(S.users.id, Number(body.userId)));
      return Response.json({ ok: true });
    }
    if (action === "make-admin") {
      await db.update(S.users).set({ isAdmin: true }).where(eq(S.users.id, Number(body.userId)));
      return Response.json({ ok: true });
    }
    if (action === "remove-admin") {
      await db.update(S.users).set({ isAdmin: false }).where(eq(S.users.id, Number(body.userId)));
      return Response.json({ ok: true });
    }
    if (action === "delete-user") {
      const uid = Number(body.userId);
      const u = (await db.select().from(S.users).where(eq(S.users.id, uid)).limit(1))[0];
      if (u?.clubId) {
        await db.update(S.clubs).set({ ownerId: null, aiManaged: true }).where(eq(S.clubs.id, u.clubId));
      }
      await db.delete(S.users).where(eq(S.users.id, uid));
      return Response.json({ ok: true });
    }
    if (action === "set-vip") {
      const days = Number(body.days ?? 30);
      const d = new Date();
      d.setDate(d.getDate() + days);
      await db.update(S.users).set({ vipUntil: d }).where(eq(S.users.id, Number(body.userId)));
      return Response.json({ ok: true });
    }

    // ---- clubs ----
    if (action === "free-club") {
      const cid = Number(body.clubId);
      const c = (await db.select().from(S.clubs).where(eq(S.clubs.id, cid)).limit(1))[0];
      if (c?.ownerId) await db.update(S.users).set({ clubId: null }).where(eq(S.users.id, c.ownerId));
      await db.update(S.clubs).set({ ownerId: null, aiManaged: true }).where(eq(S.clubs.id, cid));
      return Response.json({ ok: true });
    }
    if (action === "funds") {
      const cid = Number(body.clubId);
      const amount = Number(body.amount ?? 0);
      if (!amount) return Response.json({ error: "مبلغ؟" }, { status: 400 });
      if (amount > 0) await addTransaction(cid, "income", "prize", amount, "👑 واریز مدیریت");
      else await addTransaction(cid, "expense", "other", -amount, "👑 برداشت مدیریت");
      return Response.json({ ok: true });
    }

    // ---- players ----
    if (action === "set-overall") {
      await db.update(S.players).set({ overall: Math.max(40, Math.min(99, Number(body.overall))) }).where(eq(S.players.id, Number(body.playerId)));
      const p = (await db.select().from(S.players).where(eq(S.players.id, Number(body.playerId))).limit(1))[0];
      if (p?.clubId) await recomputeClub(p.clubId);
      return Response.json({ ok: true });
    }
    if (action === "set-value") {
      await db.update(S.players).set({ marketValue: Math.max(100000, Number(body.value)) }).where(eq(S.players.id, Number(body.playerId)));
      const p = (await db.select().from(S.players).where(eq(S.players.id, Number(body.playerId))).limit(1))[0];
      if (p?.clubId) await recomputeClub(p.clubId);
      return Response.json({ ok: true });
    }
    if (action === "move-player") {
      const pid = Number(body.playerId);
      const cid = body.clubId ? Number(body.clubId) : null;
      await db.update(S.players).set({ clubId: cid, isTransferListed: false }).where(eq(S.players.id, pid));
      if (cid) await recomputeClub(cid);
      return Response.json({ ok: true });
    }
    if (action === "heal-player") {
      await db.update(S.players).set({ injuryDays: 0, injuryType: "", suspension: 0, fitness: 100 }).where(eq(S.players.id, Number(body.playerId)));
      return Response.json({ ok: true });
    }

    // ---- matches ----
    if (action === "replay") {
      const mid = Number(body.matchId);
      await db.update(S.matches).set({ status: "scheduled", homeScore: null, awayScore: null, playedAt: null, report: null }).where(eq(S.matches.id, mid));
      return Response.json({ ok: true, warning: "نتیجه پاک شد؛ آمار بازیکنان به قبل برنگشت" });
    }
    if (action === "sim-all") {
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

    // ---- comms ----
    if (action === "broadcast") {
      await notify(null, null, body.title ?? "📢 اطلاعیه", body.body ?? "", "broadcast", "📢");
      return Response.json({ ok: true });
    }
    if (action === "add-news") {
      await db.insert(S.news).values({ title: body.title ?? "", body: body.body ?? "", tag: body.tag ?? "general" });
      return Response.json({ ok: true });
    }

    // ---- season ----
    if (action === "finish-season") {
      const result = await finishSeason();
      return Response.json({ ok: true, ...result });
    }

    return Response.json({ error: "عملیات نامشخص" }, { status: 400 });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

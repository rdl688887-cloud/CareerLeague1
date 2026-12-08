import { eq, or, and, sql, desc } from "drizzle-orm";
import { db } from "@/db";
import * as S from "@/db/schema";
import { getSessionUser, unauthorized, getUserClub, getActiveSeason, notify } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();
    const url = new URL(req.url);
    const q = url.searchParams.get("q") ?? "";
    const threadWith = url.searchParams.get("threadWith");

    const users = await db.select().from(S.users).limit(200);
    const clubs = await db.select().from(S.clubs);
    const clubById = new Map(clubs.map((c) => [c.id, c]));

    let managers = users
      .filter((u) => u.id !== user.id && !u.isBlocked)
      .map((u) => ({ ...u, club: u.clubId ? clubById.get(u.clubId) ?? null : null }));
    if (q) {
      managers = managers.filter(
        (m) =>
          (m.firstName + m.username + (m.club?.faName ?? "") + (m.club?.name ?? ""))
            .toLowerCase()
            .includes(q.toLowerCase())
      );
    }
    const managerCards = managers.slice(0, 40).map((m) => ({
      id: m.id, firstName: m.firstName, username: m.username, photoUrl: m.photoUrl,
      level: m.level, title: m.title, club: m.club ? {
        id: m.club.id, faName: m.club.faName, name: m.club.name, shortName: m.club.shortName,
        power: m.club.power, points: m.club.points, trophies: m.club.trophies,
        color1: m.club.color1, color2: m.club.color2,
      } : null,
    }));

    // inbox: latest message per counterpart
    const allMsg = await db.select().from(S.messages).where(
      or(eq(S.messages.fromUserId, user.id), eq(S.messages.toUserId, user.id))
    ).orderBy(desc(S.messages.id)).limit(200);
    const seen = new Set<number>();
    const inbox: unknown[] = [];
    for (const m of allMsg) {
      const other = m.fromUserId === user.id ? m.toUserId : m.fromUserId;
      if (seen.has(other)) continue;
      seen.add(other);
      const otherUser = users.find((u) => u.id === other);
      inbox.push({
        ...m,
        other: otherUser ? { id: otherUser.id, firstName: otherUser.firstName, username: otherUser.username } : null,
      });
    }

    let thread: unknown[] = [];
    if (threadWith) {
      thread = await db.select().from(S.messages).where(
        or(
          and(eq(S.messages.fromUserId, user.id), eq(S.messages.toUserId, Number(threadWith))),
          and(eq(S.messages.fromUserId, Number(threadWith)), eq(S.messages.toUserId, user.id))
        )
      ).orderBy(S.messages.id).limit(100);
      // mark read
      await db.update(S.messages).set({ isRead: true }).where(
        and(eq(S.messages.toUserId, user.id), eq(S.messages.fromUserId, Number(threadWith)))
      );
    }

    const club = await getUserClub(user);
    let challengesSent: unknown[] = [];
    let challengesReceived: unknown[] = [];
    if (club) {
      const s = await db.select().from(S.challenges).where(eq(S.challenges.fromClubId, club.id)).orderBy(desc(S.challenges.id)).limit(20);
      const r = await db.select().from(S.challenges).where(eq(S.challenges.toClubId, club.id)).orderBy(desc(S.challenges.id)).limit(20);
      const enrich = (list: typeof s) => list.map((c) => ({
        ...c,
        fromClub: clubById.get(c.fromClubId),
        toClub: clubById.get(c.toClubId),
      }));
      challengesSent = enrich(s);
      challengesReceived = enrich(r);
    }

    // rankings
    const byPoints = [...clubs].sort((a, b) => b.points - a.points || b.power - a.power).slice(0, 10);
    const byValue = [...clubs].sort((a, b) => b.marketValue - a.marketValue).slice(0, 10);
    const byWealth = [...clubs].sort((a, b) => b.balance - a.balance).slice(0, 10);
    const byFans = [...clubs].sort((a, b) => b.fans - a.fans).slice(0, 10);
    const byAttack = [...clubs].sort((a, b) => b.goalsFor - a.goalsFor).slice(0, 10);

    return Response.json({
      managers: managerCards, inbox, thread, challengesSent, challengesReceived,
      rankings: { byPoints, byValue, byWealth, byFans, byAttack },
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
    const action = body.action as string;

    if (action === "send") {
      const { toUserId, message } = body as { toUserId: number; message: string };
      if (!toUserId || !message?.trim()) return Response.json({ error: "پیام خالی است" }, { status: 400 });
      const target = (await db.select().from(S.users).where(eq(S.users.id, Number(toUserId))).limit(1))[0];
      if (!target) return Response.json({ error: "کاربر یافت نشد" }, { status: 404 });
      await db.insert(S.messages).values({ fromUserId: user.id, toUserId: target.id, body: String(message).slice(0, 500) });
      await notify(target.id, null, `📩 پیام جدید از ${user.firstName}`, String(message).slice(0, 120), "message", "📩");
      return Response.json({ ok: true });
    }

    if (action === "challenge") {
      const club = await getUserClub(user);
      if (!club) return Response.json({ error: "باشگاهی انتخاب نشده" }, { status: 400 });
      const toClubId = Number(body.toClubId);
      if (!toClubId || toClubId === club.id) return Response.json({ error: "حریف نامعتبر" }, { status: 400 });
      const target = (await db.select().from(S.clubs).where(eq(S.clubs.id, toClubId)).limit(1))[0];
      if (!target) return Response.json({ error: "باشگاه یافت نشد" }, { status: 404 });
      const dup = await db.select().from(S.challenges).where(and(
        eq(S.challenges.fromClubId, club.id), eq(S.challenges.toClubId, toClubId), eq(S.challenges.status, "pending")
      )).limit(1);
      if (dup[0]) return Response.json({ error: "قبلاً چالش فرستاده‌اید" }, { status: 400 });
      await db.insert(S.challenges).values({ fromClubId: club.id, toClubId });
      if (target.ownerId) {
        await notify(target.ownerId, toClubId, "⚔️ چالش دوستانه!", `${club.faName} شما را به یک بازی دوستانه دعوت کرد.`, "challenge", "⚔️");
      }
      return Response.json({ ok: true });
    }

    if (action === "respond-challenge") {
      const club = await getUserClub(user);
      if (!club) return Response.json({ error: "باشگاهی انتخاب نشده" }, { status: 400 });
      const { challengeId, accept } = body as { challengeId: number; accept: boolean };
      const ch = (await db.select().from(S.challenges).where(eq(S.challenges.id, challengeId)).limit(1))[0];
      if (!ch || ch.toClubId !== club.id || ch.status !== "pending") {
        return Response.json({ error: "چالش معتبر نیست" }, { status: 400 });
      }
      if (!accept) {
        await db.update(S.challenges).set({ status: "rejected" }).where(eq(S.challenges.id, challengeId));
        return Response.json({ ok: true, accepted: false });
      }
      const season = await getActiveSeason();
      const ins = await db.insert(S.matches).values({
        seasonId: season?.id ?? 1, round: 99, roundName: "چالش دوستانه",
        competition: "friendly", competitionFa: "چالش دوستانه",
        homeClubId: ch.fromClubId, awayClubId: ch.toClubId,
        status: "scheduled", scheduledAt: new Date(),
      }).returning();
      await db.update(S.challenges).set({ status: "accepted", matchId: ins[0].id }).where(eq(S.challenges.id, challengeId));
      return Response.json({ ok: true, accepted: true, matchId: ins[0].id });
    }

    return Response.json({ error: "عملیات نامشخص" }, { status: 400 });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

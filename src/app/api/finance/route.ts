import { eq, sql, desc } from "drizzle-orm";
import { db } from "@/db";
import * as S from "@/db/schema";
import { getSessionUser, unauthorized, getUserClub, getClubPlayers, addTransaction } from "@/lib/server";
import { facilityCost, FACILITY_INFO } from "@/lib/game-utils";

export const dynamic = "force-dynamic";

const SPONSORS = [
  "Fly Emirates ✈️", "Qatar Airways 🛫", "Adidas 👟", "Nike ✔️",
  "Pepsi 🥤", "Samsung 📱", "Toyota 🚗", "Etihad 🤝",
];

export async function GET(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();
    const club = await getUserClub(user);
    if (!club) return Response.json({ error: "باشگاهی انتخاب نشده" }, { status: 400 });
    const squad = await getClubPlayers(club.id);
    const wages = squad.reduce((a, p) => a + p.wage, 0);
    const staffList = await db.select().from(S.staff).where(eq(S.staff.clubId, club.id));
    const staffWages = staffList.reduce((a, s) => a + s.salary, 0);

    const tx = await db.select().from(S.transactions).where(eq(S.transactions.clubId, club.id)).orderBy(desc(S.transactions.id)).limit(60);
    const now = Date.now();
    const sum = (filter: (t: (typeof tx)[number]) => boolean) =>
      tx.filter(filter).reduce((a, t) => a + (t.kind === "income" ? t.amount : -t.amount), 0);
    const totalIncome = tx.filter((t) => t.kind === "income").reduce((a, t) => a + t.amount, 0);
    const totalExpense = tx.filter((t) => t.kind === "expense").reduce((a, t) => a + t.amount, 0);
    const week = sum((t) => now - new Date(t.createdAt).getTime() < 7 * 864e5);
    const day = sum((t) => now - new Date(t.createdAt).getTime() < 864e5);

    // facilities with next costs
    const fac = (club.facilities as Record<string, number>) ?? {};
    const facilities = Object.entries(FACILITY_INFO).map(([key, info]) => ({
      key,
      ...info,
      level: fac[key] ?? 1,
      nextCost: (fac[key] ?? 1) >= info.maxLevel ? null : facilityCost(key, (fac[key] ?? 1) + 1),
      capacityBonus: key === "stadium" ? Math.round(club.capacity * 0.15) : 0,
    }));

    // sponsor offers (deterministic-ish by club id + day)
    const daySeed = Math.floor(now / 864e5);
    const offers = [0, 1, 2].map((i) => {
      const idx = (club.id * 7 + daySeed * 3 + i * 5) % SPONSORS.length;
      const weekly = Math.round((club.reputation * 9000 + club.fans * 0.02 + i * 120000) / 10000) * 10000;
      return { name: SPONSORS[idx], weekly };
    });

    const canCollectShop = !tx.some(
      (t) => t.category === "shop_daily" && now - new Date(t.createdAt).getTime() < 20 * 36e5
    );

    return Response.json({
      balance: club.balance,
      wages,
      staffWages,
      totalIncome,
      totalExpense,
      profit: totalIncome - totalExpense,
      weekNet: week,
      dayNet: day,
      transactions: tx.slice(0, 30),
      facilities,
      sponsor: { name: club.sponsorName, weekly: club.sponsorWeekly },
      sponsorOffers: offers,
      ticketPrice: club.ticketPrice,
      capacity: club.capacity,
      canCollectShop,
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
    if (!club) return Response.json({ error: "باشگاهی انتخاب نشده" }, { status: 400 });
    const body = await req.json().catch(() => ({}));
    const action = body.action as string;

    if (action === "set-ticket") {
      const price = Math.max(10, Math.min(200, Number(body.price) || 35));
      await db.update(S.clubs).set({ ticketPrice: price }).where(eq(S.clubs.id, club.id));
      return Response.json({ ok: true, price });
    }

    if (action === "choose-sponsor") {
      const { name, weekly } = body as { name: string; weekly: number };
      if (!name || !weekly) return Response.json({ error: "نامعتبر" }, { status: 400 });
      await db.update(S.clubs).set({ sponsorName: String(name).slice(0, 60), sponsorWeekly: Math.round(weekly) }).where(eq(S.clubs.id, club.id));
      return Response.json({ ok: true });
    }

    if (action === "upgrade") {
      const { type } = body as { type: string };
      const info = FACILITY_INFO[type];
      if (!info) return Response.json({ error: "بخش نامعتبر" }, { status: 400 });
      const fac = { ...((club.facilities as Record<string, number>) ?? {}) };
      const level = fac[type] ?? 1;
      if (level >= info.maxLevel) return Response.json({ error: "به حداکثر سطح رسیده" }, { status: 400 });
      const cost = facilityCost(type, level + 1);
      if (club.balance < cost) return Response.json({ error: "موجودی کافی نیست" }, { status: 400 });
      fac[type] = level + 1;
      const updates: Partial<typeof club> = { facilities: fac };
      if (type === "stadium") {
        updates.capacity = Math.round(club.capacity * 1.15);
      }
      await db.update(S.clubs).set(updates).where(eq(S.clubs.id, club.id));
      await addTransaction(club.id, "expense", "facility", cost, `🏟️ ارتقای ${info.fa} به سطح ${level + 1}`);
      const { recomputeClub, notify } = await import("@/lib/server");
      await recomputeClub(club.id);
      await notify(user.id, club.id, "🏟️ ارتقا کامل شد!", `${info.fa} به سطح ${level + 1} ارتقا یافت.`, "facility", "🏟️");
      return Response.json({ ok: true, level: level + 1, cost });
    }

    if (action === "collect-shop") {
      const tx = await db.select().from(S.transactions).where(eq(S.transactions.clubId, club.id)).orderBy(desc(S.transactions.id)).limit(60);
      const now = Date.now();
      if (tx.some((t) => t.category === "shop_daily" && now - new Date(t.createdAt).getTime() < 20 * 36e5)) {
        return Response.json({ error: "امروز قبلاً برداشت کرده‌اید" }, { status: 400 });
      }
      const fac = (club.facilities as Record<string, number>) ?? {};
      const amount = Math.round(club.fans * 0.03 * (fac.shop ?? 1) + 50000);
      await addTransaction(club.id, "income", "shop_daily", amount, "🛍️ درآمد روزانه فروشگاه باشگاه");
      return Response.json({ ok: true, amount });
    }

    return Response.json({ error: "عملیات نامشخص" }, { status: 400 });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

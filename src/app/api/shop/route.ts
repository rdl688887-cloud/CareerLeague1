import { eq, and, sql } from "drizzle-orm";
import { db } from "@/db";
import * as S from "@/db/schema";
import { getSessionUser, unauthorized, getUserClub, addTransaction, notify } from "@/lib/server";

export const dynamic = "force-dynamic";

const MISSIONS = [
  { id: 9001, title: "اولین قدم 👟", desc: "۳ مسابقه انجام بده", reward: { coins: 100, cash: 1000000 }, check: "matches3" },
  { id: 9002, title: "طعم پیروزی 🏅", desc: "۲ مسابقه ببر", reward: { coins: 120, cash: 1500000 }, check: "wins2" },
  { id: 9003, title: "ماشین گلزنی ⚽", desc: "۵ گل بزن", reward: { coins: 100, cash: 800000 }, check: "goals5" },
  { id: 9004, title: "سخت‌کوش 💪", desc: "۵ جلسه تمرین برگزار کن", reward: { coins: 80, cash: 500000 }, check: "train5" },
  { id: 9005, title: "معامله‌گر 🔄", desc: "یک بازیکن جذب کن", reward: { coins: 150, cash: 0 }, check: "buy1" },
  { id: 9006, title: "سازنده 🏟️", desc: "یک بخش باشگاه را ارتقا بده", reward: { coins: 120, cash: 0 }, check: "facility1" },
  { id: 9007, title: "قدرت برتر 🌟", desc: "قدرت تیم را به ۸۵ برسان", reward: { coins: 200, cash: 2000000 }, check: "power85" },
];

async function missionProgress(clubId: number | null) {
  if (!clubId) return {};
  const club = (await db.select().from(S.clubs).where(eq(S.clubs.id, clubId)).limit(1))[0];
  if (!club) return {};
  const tx = await db.select({ category: S.transactions.category }).from(S.transactions).where(eq(S.transactions.clubId, clubId)).limit(500);
  const hist = await db.select({ c: sql<number>`count(*)` }).from(S.transferHistory).where(eq(S.transferHistory.toClubId, clubId));
  const played = club.wins + club.draws + club.losses;
  return {
    matches3: { cur: played, need: 3, done: played >= 3 },
    wins2: { cur: club.wins, need: 2, done: club.wins >= 2 },
    goals5: { cur: club.goalsFor, need: 5, done: club.goalsFor >= 5 },
    train5: { cur: tx.filter((t) => t.category === "training").length, need: 5, done: tx.filter((t) => t.category === "training").length >= 5 },
    buy1: { cur: Number(hist[0]?.c ?? 0), need: 1, done: Number(hist[0]?.c ?? 0) >= 1 },
    facility1: { cur: tx.filter((t) => t.category === "facility").length, need: 1, done: tx.filter((t) => t.category === "facility").length >= 1 },
    power85: { cur: club.power, need: 85, done: club.power >= 85 },
  } as Record<string, { cur: number; need: number; done: boolean }>;
}

export async function GET(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();
    const products = await db.select().from(S.products).where(eq(S.products.isActive, true));
    const purchases = await db.select().from(S.purchases).where(eq(S.purchases.userId, user.id)).limit(50);
    const claimedMissions = new Set(purchases.filter((p) => p.productId >= 9000).map((p) => p.productId));
    const progress = await missionProgress(user.clubId);
    const missions = MISSIONS.map((m) => ({
      ...m,
      progress: progress[m.check] ?? { cur: 0, need: 1, done: false },
      claimed: claimedMissions.has(m.id),
    }));
    const today = new Date().toISOString().slice(0, 10);
    const vip = user.vipUntil ? new Date(user.vipUntil) > new Date() : false;
    return Response.json({
      products, purchases: purchases.slice(0, 20), missions,
      coins: user.coins, vip, vipUntil: user.vipUntil,
      streak: user.dailyStreak, canClaimDaily: user.lastDailyClaim !== today,
      theme: user.theme, frame: user.frame, title: user.title,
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

    // ---- PURCHASE ----
    if (action === "purchase") {
      const productId = Number(body.productId);
      const product = (await db.select().from(S.products).where(eq(S.products.id, productId)).limit(1))[0];
      if (!product || !product.isActive) return Response.json({ error: "محصول یافت نشد" }, { status: 404 });
      if (user.coins < product.price) return Response.json({ error: "سکه کافی نیست" }, { status: 400 });
      await db.update(S.users).set({ coins: user.coins - product.price }).where(eq(S.users.id, user.id));
      await db.insert(S.purchases).values({ userId: user.id, productId, price: product.price });
      const payload = (product.payload as Record<string, unknown>) ?? {};
      if (product.kind === "vip") {
        const days = Number(payload.days ?? 7);
        const base = user.vipUntil && new Date(user.vipUntil) > new Date() ? new Date(user.vipUntil) : new Date();
        base.setDate(base.getDate() + days);
        await db.update(S.users).set({ vipUntil: base }).where(eq(S.users.id, user.id));
      } else if (product.kind === "theme" && payload.theme) {
        await db.update(S.users).set({ theme: String(payload.theme) }).where(eq(S.users.id, user.id));
      } else if (product.kind === "frame" && payload.frame) {
        await db.update(S.users).set({ frame: String(payload.frame) }).where(eq(S.users.id, user.id));
      } else if (product.kind === "badge" && payload.title) {
        await db.update(S.users).set({ title: String(payload.title) }).where(eq(S.users.id, user.id));
      }
      await notify(user.id, user.clubId, "🛍️ خرید موفق!", `${product.faName} به حساب شما اضافه شد.`, "shop", "🛍️");
      return Response.json({ ok: true });
    }

    // ---- DAILY REWARD ----
    if (action === "claim-daily") {
      const today = new Date().toISOString().slice(0, 10);
      if (user.lastDailyClaim === today) return Response.json({ error: "جایزه امروز را گرفته‌اید" }, { status: 400 });
      const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
      const streak = user.lastDailyClaim === yesterday ? user.dailyStreak + 1 : 1;
      const vip = user.vipUntil ? new Date(user.vipUntil) > new Date() : false;
      const coins = (50 + Math.min(7, streak) * 15) * (vip ? 2 : 1);
      const cash = (500000 + Math.min(7, streak) * 250000) * (vip ? 2 : 1);
      await db.update(S.users).set({ coins: user.coins + coins, lastDailyClaim: today, dailyStreak: streak, xp: user.xp + 50 }).where(eq(S.users.id, user.id));
      await db.insert(S.dailyRewards).values({ userId: user.id, dayDate: today, streak, rewardCoins: coins, rewardCash: cash });
      if (user.clubId) {
        await addTransaction(user.clubId, "income", "prize", cash, `🎁 جایزه ورود روزانه (روز ${streak})`);
      }
      return Response.json({ ok: true, coins, cash, streak, vip });
    }

    // ---- MISSION CLAIM ----
    if (action === "claim-mission") {
      const missionId = Number(body.missionId);
      const mission = MISSIONS.find((m) => m.id === missionId);
      if (!mission) return Response.json({ error: "مأموریت یافت نشد" }, { status: 404 });
      const claimed = await db.select().from(S.purchases).where(and(eq(S.purchases.userId, user.id), eq(S.purchases.productId, missionId))).limit(1);
      if (claimed[0]) return Response.json({ error: "قبلاً دریافت شده" }, { status: 400 });
      const progress = await missionProgress(user.clubId);
      const p = progress[mission.check];
      if (!p?.done) return Response.json({ error: "مأموریت هنوز کامل نشده" }, { status: 400 });
      await db.update(S.users).set({ coins: user.coins + mission.reward.coins, xp: user.xp + 100 }).where(eq(S.users.id, user.id));
      await db.insert(S.purchases).values({ userId: user.id, productId: missionId, price: 0 });
      if (mission.reward.cash > 0 && user.clubId) {
        await addTransaction(user.clubId, "income", "prize", mission.reward.cash, `🎯 جایزه مأموریت: ${mission.title}`);
      }
      return Response.json({ ok: true, ...mission.reward });
    }

    // ---- APPLY COSMETIC (already owned) ----
    if (action === "apply") {
      const { kind, value } = body as { kind: string; value: string };
      if (kind === "theme") await db.update(S.users).set({ theme: String(value).slice(0, 20) }).where(eq(S.users.id, user.id));
      else if (kind === "frame") await db.update(S.users).set({ frame: String(value).slice(0, 20) }).where(eq(S.users.id, user.id));
      else return Response.json({ error: "نامعتبر" }, { status: 400 });
      return Response.json({ ok: true });
    }

    return Response.json({ error: "عملیات نامشخص" }, { status: 400 });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

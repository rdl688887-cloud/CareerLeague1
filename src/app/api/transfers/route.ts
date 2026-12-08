import { eq, and, sql, desc, isNull } from "drizzle-orm";
import { db } from "@/db";
import * as S from "@/db/schema";
import {
  getSessionUser, unauthorized, getUserClub, getClubPlayers,
  ensureLineup, recomputeClub, addTransaction, notifyClubManagers, getActiveSeason,
} from "@/lib/server";

export const dynamic = "force-dynamic";

async function clubMap() {
  const clubs = await db.select().from(S.clubs);
  return new Map(clubs.map((c) => [c.id, c]));
}

export async function GET(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();
    const club = await getUserClub(user);
    const url = new URL(req.url);
    const search = url.searchParams.get("search") ?? "";
    const pos = url.searchParams.get("pos") ?? "";
    const maxPrice = Number(url.searchParams.get("maxPrice") ?? 0);

    const listings = await db.select().from(S.transfers).where(eq(S.transfers.status, "active")).orderBy(desc(S.transfers.id)).limit(100);
    const playerIds = listings.map((l) => l.playerId);
    const allPlayers = await db.select().from(S.players).limit(3000);
    const byId = new Map(allPlayers.map((p) => [p.id, p]));
    const clubs = await clubMap();

    let market = listings
      .map((l) => ({ listing: l, player: byId.get(l.playerId), seller: clubs.get(l.fromClubId) }))
      .filter((x) => x.player);
    if (search) market = market.filter((x) => x.player!.name.toLowerCase().includes(search.toLowerCase()));
    if (pos) market = market.filter((x) => x.player!.position === pos);
    if (maxPrice > 0) market = market.filter((x) => x.listing.askingPrice <= maxPrice);

    const freeAgents = allPlayers.filter((p) => !p.clubId && !p.isYouth).sort((a, b) => b.overall - a.overall).slice(0, 30);

    let sent: unknown[] = [];
    let received: unknown[] = [];
    let myListings: unknown[] = [];
    if (club) {
      const s = await db.select().from(S.transferOffers).where(eq(S.transferOffers.fromClubId, club.id)).orderBy(desc(S.transferOffers.id)).limit(30);
      const r = await db.select().from(S.transferOffers).where(eq(S.transferOffers.toClubId, club.id)).orderBy(desc(S.transferOffers.id)).limit(30);
      const enrich = (o: typeof s) =>
        o.map((x) => ({
          ...x,
          player: byId.get(x.playerId),
          fromClub: clubs.get(x.fromClubId),
          toClub: x.toClubId ? clubs.get(x.toClubId) : null,
        }));
      sent = enrich(s);
      received = enrich(r);
      myListings = listings.filter((l) => l.fromClubId === club.id).map((l) => ({ listing: l, player: byId.get(l.playerId) }));
    }
    const history = await db.select().from(S.transferHistory).orderBy(desc(S.transferHistory.id)).limit(30);

    return Response.json({ market, freeAgents, sent, received, myListings, history });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

async function completeTransfer(
  playerId: number,
  buyerId: number,
  sellerId: number | null,
  amount: number,
  isLoan: boolean,
  swapPlayerId?: number | null
) {
  const season = await getActiveSeason();
  const player = (await db.select().from(S.players).where(eq(S.players.id, playerId)).limit(1))[0];
  if (!player) throw new Error("بازیکن یافت نشد");
  const buyer = (await db.select().from(S.clubs).where(eq(S.clubs.id, buyerId)).limit(1))[0];
  if (!buyer) throw new Error("خریدار یافت نشد");
  if (buyer.balance < amount) throw new Error("موجودی خریدار کافی نیست");

  const clubs = await clubMap();
  const sellerName = sellerId ? clubs.get(sellerId)?.faName ?? "" : "بازیکن آزاد";
  const buyerName = buyer.faName;

  // swap: move swap player to seller first
  if (swapPlayerId) {
    const sw = (await db.select().from(S.players).where(eq(S.players.id, swapPlayerId)).limit(1))[0];
    if (!sw || sw.clubId !== buyerId) throw new Error("بازیکن معاوضه نامعتبر");
    if (sellerId) {
      await db.update(S.players).set({ clubId: sellerId, isTransferListed: false, askingPrice: null }).where(eq(S.players.id, sw.id));
      const bl = await ensureLineup(buyerId);
      if (bl) {
        const starters = (bl.starters as { playerId: number }[]).filter((s) => s.playerId !== sw.id);
        const subs = ((bl.subs as number[]) ?? []).filter((id) => id !== sw.id);
        await db.update(S.lineups).set({ starters, subs }).where(eq(S.lineups.clubId, buyerId));
      }
      await db.insert(S.transferHistory).values({
        playerId: sw.id, playerName: sw.name,
        fromClubId: buyerId, fromClubName: buyerName,
        toClubId: sellerId, toClubName: sellerName,
        amount: 0, type: "swap", seasonId: season?.id ?? 1,
      });
    }
  }

  // money
  await addTransaction(buyerId, "expense", "transfer_out", amount, `🔄 خرید ${player.name} از ${sellerName}${isLoan ? " (قرضی)" : ""}`);
  if (sellerId) {
    await addTransaction(sellerId, "income", "transfer_in", amount, `🔄 فروش ${player.name} به ${buyerName}${isLoan ? " (قرضی)" : ""}`);
  }

  // move player
  const newWage = isLoan ? player.wage : Math.round(player.wage * 1.1);
  await db.update(S.players).set({
    clubId: buyerId,
    wage: newWage,
    contractYears: isLoan ? player.contractYears : 3,
    isTransferListed: false,
    askingPrice: null,
    isLoanListed: false,
    morale: 80,
  }).where(eq(S.players.id, playerId));

  // remove from seller lineup
  if (sellerId) {
    const sl = await ensureLineup(sellerId);
    if (sl) {
      const starters = (sl.starters as { playerId: number }[]).filter((s) => s.playerId !== playerId);
      const subs = ((sl.subs as number[]) ?? []).filter((id) => id !== playerId);
      await db.update(S.lineups).set({ starters, subs }).where(eq(S.lineups.clubId, sellerId));
    }
  }

  await db.insert(S.transferHistory).values({
    playerId, playerName: player.name,
    fromClubId: sellerId, fromClubName: sellerName,
    toClubId: buyerId, toClubName: buyerName,
    amount, type: isLoan ? "loan" : "transfer", seasonId: season?.id ?? 1,
  });

  // cancel other pending offers + listing
  await db.update(S.transferOffers).set({ status: "cancelled" }).where(and(eq(S.transferOffers.playerId, playerId), eq(S.transferOffers.status, "pending")));
  await db.update(S.transfers).set({ status: "completed" }).where(and(eq(S.transfers.playerId, playerId), eq(S.transfers.status, "active")));

  await recomputeClub(buyerId);
  if (sellerId) await recomputeClub(sellerId);
  return { buyerName, sellerName };
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();
    const club = await getUserClub(user);
    if (!club) return Response.json({ error: "باشگاهی انتخاب نشده" }, { status: 400 });
    const body = await req.json().catch(() => ({}));
    const action = body.action as string;

    // ---- LIST player for sale ----
    if (action === "list") {
      const { playerId, price, type } = body as { playerId: number; price: number; type: string };
      const squad = await getClubPlayers(club.id);
      const p = squad.find((x) => x.id === playerId);
      if (!p) return Response.json({ error: "بازیکن یافت نشد" }, { status: 404 });
      if (p.isYouth) return Response.json({ error: "بازیکن آکادمی قابل فروش نیست" }, { status: 400 });
      const asking = Math.max(100000, Math.round(Number(price) || p.marketValue));
      const ex = await db.select().from(S.transfers).where(and(eq(S.transfers.playerId, playerId), eq(S.transfers.status, "active"))).limit(1);
      if (ex[0]) return Response.json({ error: "این بازیکن قبلاً در بازار است" }, { status: 400 });
      await db.insert(S.transfers).values({ playerId, fromClubId: club.id, type: type === "loan" ? "loan" : "sale", askingPrice: asking });
      await db.update(S.players).set({ isTransferListed: true, askingPrice: asking }).where(eq(S.players.id, playerId));
      return Response.json({ ok: true });
    }

    // ---- UNLIST ----
    if (action === "unlist") {
      const { transferId } = body as { transferId: number };
      const t = (await db.select().from(S.transfers).where(eq(S.transfers.id, transferId)).limit(1))[0];
      if (!t || t.fromClubId !== club.id) return Response.json({ error: "یافت نشد" }, { status: 404 });
      await db.update(S.transfers).set({ status: "cancelled" }).where(eq(S.transfers.id, transferId));
      await db.update(S.players).set({ isTransferListed: false, askingPrice: null }).where(eq(S.players.id, t.playerId));
      return Response.json({ ok: true });
    }

    // ---- MAKE OFFER ----
    if (action === "offer") {
      const { playerId, amount, message, isLoan, swapPlayerId } = body as {
        playerId: number; amount: number; message?: string; isLoan?: boolean; swapPlayerId?: number;
      };
      const target = (await db.select().from(S.players).where(eq(S.players.id, playerId)).limit(1))[0];
      if (!target) return Response.json({ error: "بازیکن یافت نشد" }, { status: 404 });
      if (!target.clubId) return Response.json({ error: "برای بازیکن آزاد از دکمه جذب استفاده کنید" }, { status: 400 });
      if (target.clubId === club.id) return Response.json({ error: "این بازیکن شماست" }, { status: 400 });
      if (target.isYouth) return Response.json({ error: "امکان خرید بازیکن آکادمی دیگران نیست" }, { status: 400 });
      const offerAmount = Math.round(Number(amount) || 0);
      if (offerAmount <= 0) return Response.json({ error: "مبلغ نامعتبر" }, { status: 400 });
      if (club.balance < offerAmount) return Response.json({ error: "موجودی کافی نیست" }, { status: 400 });
      if (swapPlayerId) {
        const sw = (await db.select().from(S.players).where(eq(S.players.id, swapPlayerId)).limit(1))[0];
        if (!sw || sw.clubId !== club.id) return Response.json({ error: "بازیکن معاوضه نامعتبر" }, { status: 400 });
      }
      // duplicate check
      const dup = await db.select().from(S.transferOffers).where(and(
        eq(S.transferOffers.playerId, playerId),
        eq(S.transferOffers.fromClubId, club.id),
        eq(S.transferOffers.status, "pending")
      )).limit(1);
      if (dup[0]) return Response.json({ error: "قبلاً برای این بازیکن پیشنهاد داده‌اید" }, { status: 400 });
      // squad cap
      const squad = await getClubPlayers(club.id);
      if (squad.length >= 30) return Response.json({ error: "ظرفیت تیم تکمیل است" }, { status: 400 });

      const listing = (await db.select().from(S.transfers).where(and(eq(S.transfers.playerId, playerId), eq(S.transfers.status, "active"))).limit(1))[0];
      const seller = (await db.select().from(S.clubs).where(eq(S.clubs.id, target.clubId)).limit(1))[0];

      // AI seller auto-decision: accept if meets asking or >= 115% value (and player not crucial? keep simple)
      if (seller && !seller.ownerId) {
        const threshold = listing ? listing.askingPrice : Math.round(target.marketValue * 1.15);
        if (offerAmount >= threshold && !isLoan) {
          const r = await completeTransfer(playerId, club.id, seller.id, offerAmount, false, swapPlayerId ?? null);
          await notifyClubManagers(club.id, "✅ خرید موفق!", `${target.name} با مبلغ ${(offerAmount / 1e6).toFixed(1)}M€ از ${r.sellerName} به تیم شما پیوست!`, "transfer", "🔄");
          return Response.json({ ok: true, autoAccepted: true });
        }
        if (offerAmount >= threshold * 0.85) {
          return Response.json({ error: `باشگاه ${seller.faName} مبلغ بیشتری می‌خواهد (حداقل ${((threshold) / 1e6).toFixed(1)}M€)` }, { status: 400 });
        }
        return Response.json({ error: `پیشنهاد توسط ${seller.faName} رد شد (مبلغ خیلی کم)` }, { status: 400 });
      }

      await db.insert(S.transferOffers).values({
        playerId, fromClubId: club.id, toClubId: target.clubId,
        transferId: listing?.id ?? null, amount: offerAmount,
        message: `${message ?? ""}${swapPlayerId ? ` [معاوضه با بازیکن #${swapPlayerId}]` : ""}`.slice(0, 300),
        isLoan: !!isLoan,
      });
      await notifyClubManagers(target.clubId, "📩 پیشنهاد خرید جدید", `${club.faName} برای ${target.name} مبلغ ${(offerAmount / 1e6).toFixed(1)}M€ پیشنهاد داد.`, "transfer", "📩");
      return Response.json({ ok: true });
    }

    // ---- ACCEPT OFFER (seller) ----
    if (action === "accept-offer") {
      const { offerId } = body as { offerId: number };
      const offer = (await db.select().from(S.transferOffers).where(eq(S.transferOffers.id, offerId)).limit(1))[0];
      if (!offer || offer.status !== "pending") return Response.json({ error: "پیشنهاد معتبر نیست" }, { status: 400 });
      if (offer.toClubId !== club.id) return Response.json({ error: "این پیشنهاد برای شما نیست" }, { status: 403 });
      const player = (await db.select().from(S.players).where(eq(S.players.id, offer.playerId)).limit(1))[0];
      if (!player || player.clubId !== club.id) {
        await db.update(S.transferOffers).set({ status: "cancelled" }).where(eq(S.transferOffers.id, offerId));
        return Response.json({ error: "بازیکن دیگر در تیم شما نیست" }, { status: 400 });
      }
      const buyer = (await db.select().from(S.clubs).where(eq(S.clubs.id, offer.fromClubId)).limit(1))[0];
      if (!buyer || buyer.balance < offer.amount) return Response.json({ error: "موجودی خریدار کافی نیست" }, { status: 400 });
      // extract swap player id from message
      const swapMatch = /#(\d+)/.exec(offer.message ?? "");
      const swapId = swapMatch ? Number(swapMatch[1]) : null;
      await completeTransfer(offer.playerId, offer.fromClubId, club.id, offer.amount, offer.isLoan, swapId);
      await db.update(S.transferOffers).set({ status: "accepted", decidedAt: new Date() }).where(eq(S.transferOffers.id, offerId));
      await notifyClubManagers(offer.fromClubId, "✅ پیشنهاد قبول شد!", `${player.name} به تیم شما پیوست!`, "transfer", "✅");
      await notifyClubManagers(club.id, "💰 فروش بازیکن", `${player.name} فروخته شد. مبلغ به حساب واریز شد.`, "transfer", "💰");
      return Response.json({ ok: true });
    }

    // ---- REJECT OFFER ----
    if (action === "reject-offer") {
      const { offerId } = body as { offerId: number };
      const offer = (await db.select().from(S.transferOffers).where(eq(S.transferOffers.id, offerId)).limit(1))[0];
      if (!offer || offer.toClubId !== club.id) return Response.json({ error: "یافت نشد" }, { status: 404 });
      await db.update(S.transferOffers).set({ status: "rejected", decidedAt: new Date() }).where(eq(S.transferOffers.id, offerId));
      await notifyClubManagers(offer.fromClubId, "❌ پیشنهاد رد شد", `پیشنهاد شما برای بازیکن رد شد.`, "transfer", "❌");
      return Response.json({ ok: true });
    }

    // ---- CANCEL OFFER (buyer) ----
    if (action === "cancel-offer") {
      const { offerId } = body as { offerId: number };
      const offer = (await db.select().from(S.transferOffers).where(eq(S.transferOffers.id, offerId)).limit(1))[0];
      if (!offer || offer.fromClubId !== club.id) return Response.json({ error: "یافت نشد" }, { status: 404 });
      await db.update(S.transferOffers).set({ status: "cancelled" }).where(eq(S.transferOffers.id, offerId));
      return Response.json({ ok: true });
    }

    // ---- BUY FREE AGENT ----
    if (action === "buy-free") {
      const { playerId } = body as { playerId: number };
      const p = (await db.select().from(S.players).where(eq(S.players.id, playerId)).limit(1))[0];
      if (!p || p.clubId || p.isYouth) return Response.json({ error: "بازیکن آزاد نیست" }, { status: 400 });
      const squad = await getClubPlayers(club.id);
      if (squad.length >= 30) return Response.json({ error: "ظرفیت تیم تکمیل است" }, { status: 400 });
      const bonus = Math.round(p.marketValue * 0.12);
      if (club.balance < bonus) return Response.json({ error: "موجودی کافی برای پاداش امضا نیست" }, { status: 400 });
      await completeTransfer(playerId, club.id, null, bonus, false);
      await notifyClubManagers(club.id, "✍️ جذب بازیکن آزاد", `${p.name} به تیم شما پیوست!`, "transfer", "✍️");
      return Response.json({ ok: true, bonus });
    }

    return Response.json({ error: "عملیات نامشخص" }, { status: 400 });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

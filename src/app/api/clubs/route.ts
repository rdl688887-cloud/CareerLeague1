import { eq, sql, and } from "drizzle-orm";
import { db } from "@/db";
import * as S from "@/db/schema";
import { getSessionUser, unauthorized, addTransaction, notify } from "@/lib/server";

export const dynamic = "force-dynamic";

// List clubs with filters
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const search = url.searchParams.get("search") ?? "";
    const country = url.searchParams.get("country") ?? "";
    const league = url.searchParams.get("league") ?? "";
    const available = url.searchParams.get("available") ?? "";

    let rows = await db.select().from(S.clubs).orderBy(sql`${S.clubs.power} DESC`);
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.faName.includes(search) ||
          c.shortName.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q)
      );
    }
    if (country) rows = rows.filter((c) => c.country === country || c.faCountry === country);
    if (league) rows = rows.filter((c) => c.league === league || c.faLeague === league);
    if (available === "1") rows = rows.filter((c) => !c.ownerId);

    // attach owner names
    const owners = await db.select().from(S.users);
    const ownerById = new Map(owners.map((u) => [u.id, u]));
    const data = rows.map((c) => ({
      ...c,
      ownerName: c.ownerId ? ownerById.get(c.ownerId)?.firstName ?? "مدیر" : null,
    }));
    const countries = Array.from(new Set((await db.select().from(S.clubs)).map((c) => c.faCountry)));
    const leagues = Array.from(new Set((await db.select().from(S.clubs)).map((c) => c.faLeague)));
    return Response.json({ clubs: data, countries, leagues });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

// Select a club (one manager per club, no rename allowed)
export async function POST(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();
    if (user.clubId) {
      return Response.json({ error: "شما قبلاً یک باشگاه دارید" }, { status: 400 });
    }
    const body = await req.json().catch(() => ({}));
    const clubId = Number(body.clubId);
    if (!clubId) return Response.json({ error: "باشگاه انتخاب نشده" }, { status: 400 });

    const rows = await db.select().from(S.clubs).where(eq(S.clubs.id, clubId)).limit(1);
    const club = rows[0];
    if (!club) return Response.json({ error: "باشگاه یافت نشد" }, { status: 404 });
    if (club.ownerId) {
      return Response.json({ error: "این باشگاه قبلاً مدیر دارد" }, { status: 400 });
    }

    await db.update(S.clubs).set({ ownerId: user.id, aiManaged: false }).where(eq(S.clubs.id, clubId));
    await db.update(S.users).set({ clubId }).where(eq(S.users.id, user.id));

    // welcome bonus
    await addTransaction(clubId, "income", "prize", 5000000, "🎁 پاداش خوش‌آمد به CareerLeague1");
    await notify(user.id, clubId, "به باشگاه خوش آمدی! 🎉", `مدیریت ${club.faName} به شما سپرده شد. پاداش خوش‌آمد ۵ میلیون یورو به حساب باشگاه واریز شد.`, "club", "🏟️");

    const updated = (await db.select().from(S.clubs).where(eq(S.clubs.id, clubId)).limit(1))[0];
    return Response.json({ ok: true, club: updated });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

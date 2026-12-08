import { eq, or, and, sql, desc } from "drizzle-orm";
import { db } from "@/db";
import * as S from "@/db/schema";
import { getSessionUser, unauthorized } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();
    const notifs = await db.select().from(S.notifications).where(
      or(eq(S.notifications.userId, user.id), sql`${S.notifications.userId} IS NULL`)
    ).orderBy(desc(S.notifications.id)).limit(60);
    const newsList = await db.select().from(S.news).orderBy(desc(S.news.id)).limit(30);
    const unread = notifs.filter((n) => !n.isRead).length;
    return Response.json({ notifications: notifs, news: newsList, unread });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();
    const body = await req.json().catch(() => ({}));
    if (body.all) {
      await db.update(S.notifications).set({ isRead: true }).where(eq(S.notifications.userId, user.id));
      return Response.json({ ok: true });
    }
    if (body.id) {
      await db.update(S.notifications).set({ isRead: true }).where(and(eq(S.notifications.id, Number(body.id)), eq(S.notifications.userId, user.id)));
      return Response.json({ ok: true });
    }
    return Response.json({ error: "نامشخص" }, { status: 400 });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

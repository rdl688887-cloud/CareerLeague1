import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as S from "@/db/schema";
import { validateTelegramInitData } from "@/lib/telegram-auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { initData, telegramId, firstName, username, photoUrl } = body as {
      initData?: string;
      telegramId?: string;
      firstName?: string;
      username?: string;
      photoUrl?: string;
    };

    const botToken = process.env.BOT_TOKEN ?? "";
    let tid = "";
    let fname = "بازیکن";
    let uname = "";
    let photo = "";
    let verified = false;

    if (initData && botToken) {
      const v = validateTelegramInitData(initData, botToken);
      if (v.ok && v.user) {
        tid = String(v.user.id);
        fname = v.user.first_name ?? "بازیکن";
        uname = v.user.username ?? "";
        photo = v.user.photo_url ?? "";
        verified = true;
      }
    }
    // fallback: unsafe telegram data or demo id (sandbox without bot token)
    if (!tid && telegramId) {
      tid = String(telegramId);
      fname = firstName || "بازیکن";
      uname = username || "";
      photo = photoUrl || "";
    }
    if (!tid) {
      return Response.json({ error: "اطلاعات ورود نامعتبر است" }, { status: 400 });
    }

    let user = (await db.select().from(S.users).where(eq(S.users.telegramId, tid)).limit(1))[0];
    let isNew = false;
    if (!user) {
      // first user ever becomes admin (bootstrap)
      const count = await db.select({ id: S.users.id }).from(S.users).limit(1);
      const ins = await db
        .insert(S.users)
        .values({
          telegramId: tid,
          firstName: fname,
          username: uname,
          photoUrl: photo,
          isAdmin: count.length === 0,
          totalLogins: 1,
        })
        .returning();
      user = ins[0];
      isNew = true;
    } else {
      if (user.isBlocked) {
        return Response.json({ error: "حساب شما مسدود شده است" }, { status: 403 });
      }
      const upd = await db
        .update(S.users)
        .set({
          firstName: fname || user.firstName,
          username: uname || user.username,
          photoUrl: photo || user.photoUrl,
          lastActive: new Date(),
          totalLogins: user.totalLogins + 1,
        })
        .where(eq(S.users.id, user.id))
        .returning();
      user = upd[0];
    }

    return Response.json({ ok: true, user, isNew, verified });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

import { eq, and, sql, isNull } from "drizzle-orm";
import { db } from "@/db";
import * as S from "@/db/schema";
import {
  getSessionUser, unauthorized, getUserClub, getClubPlayers,
  ensureLineup, buildAutoLineup, recomputeClub, addTransaction, notify, getActiveSeason,
} from "@/lib/server";
import { formationSlots, calcOverall, marketValueFor, wageFor, TRAINING_TYPES } from "@/lib/game-utils";

export const dynamic = "force-dynamic";

const YOUTH_FIRST = ["آرش", "پارسا", "امیر", "کیان", "دانیال", "رادین", "سام", "ماهان", "آریا", "نیما", "بردیا", "شایان", "عرفان", "متین", "پوریا", "ایلیا", "رامتین", "هیراد", "آرمان", "سروش"];
const YOUTH_LAST = ["محمدی", "کریمی", "احمدی", "رضایی", "حسینی", "موسوی", "جعفری", "صادقی", "نوری", "فتحی", "کاظمی", "مرادی", "عزیزی", "رحیمی", "شریفی", "قاسمی", "نجفی", "حیدری", "اکبری", "زارعی"];
const YOUTH_POS = ["GK", "CB", "RB", "LB", "CDM", "CM", "CAM", "RM", "LM", "RW", "LW", "ST", "CF"];

export async function GET(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();
    const club = await getUserClub(user);
    if (!club) return Response.json({ error: "باشگاهی انتخاب نشده" }, { status: 400 });

    const squad = await getClubPlayers(club.id);
    const lineup = await ensureLineup(club.id);
    const staffList = await db.select().from(S.staff).where(eq(S.staff.clubId, club.id));
    const prospects = await db
      .select()
      .from(S.players)
      .where(and(isNull(S.players.clubId), eq(S.players.isYouth, true)));
    // my academy prospects = scouts rows
    const myScouts = await db.select().from(S.scouts).where(eq(S.scouts.clubId, club.id));
    const myYouthIds = new Set(myScouts.filter((s) => s.status === "new" || s.status === "signed").map((s) => s.youthId));
    const myProspects = prospects.filter((p) => myYouthIds.has(p.id));

    const injured = squad.filter((p) => p.injuryDays > 0);
    const suspended = squad.filter((p) => p.suspension > 0);

    return Response.json({
      squad: squad.sort((a, b) => b.overall - a.overall),
      lineup,
      slots: formationSlots(lineup?.formation ?? "4-3-3"),
      staff: staffList,
      prospects: myProspects,
      scoutReports: myScouts,
      injured,
      suspended,
      facilities: club.facilities,
      trainingTypes: TRAINING_TYPES,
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
    const fac = (club.facilities as Record<string, number>) ?? {};
    const staffList = await db.select().from(S.staff).where(eq(S.staff.clubId, club.id));
    const staffBonus = (role: string) => staffList.filter((s) => s.role === role).reduce((a, s) => a + s.effect, 0);

    // ---------- SAVE LINEUP ----------
    if (action === "save-lineup") {
      const { formation, mentality, starters, subs, captainId, penaltyId, freeKickId, cornerId } = body;
      if (!Array.isArray(starters) || starters.length > 11) {
        return Response.json({ error: "ترکیب نامعتبر است" }, { status: 400 });
      }
      const squad = await getClubPlayers(club.id);
      const ids = new Set(squad.map((p) => p.id));
      for (const s of starters) {
        if (!ids.has(s.playerId)) return Response.json({ error: "بازیکن نامعتبر در ترکیب" }, { status: 400 });
      }
      for (const id of subs ?? []) {
        if (!ids.has(id)) return Response.json({ error: "بازیکن ذخیره نامعتبر" }, { status: 400 });
      }
      const allIds = [...starters.map((s: { playerId: number }) => s.playerId), ...(subs ?? [])];
      if (new Set(allIds).size !== allIds.length) {
        return Response.json({ error: "بازیکن تکراری در ترکیب" }, { status: 400 });
      }
      await db.update(S.lineups).set({
        formation: formation ?? "4-3-3",
        mentality: mentality ?? "balanced",
        starters, subs: subs ?? [],
        captainId: captainId ?? null, penaltyId: penaltyId ?? null,
        freeKickId: freeKickId ?? null, cornerId: cornerId ?? null,
        updatedAt: new Date(),
      }).where(eq(S.lineups.clubId, club.id));
      const lineup = await ensureLineup(club.id);
      return Response.json({ ok: true, lineup });
    }

    // ---------- AUTO LINEUP ----------
    if (action === "auto-lineup") {
      const formation = body.formation ?? "4-3-3";
      const auto = await buildAutoLineup(club.id, formation);
      await db.update(S.lineups).set({
        formation,
        starters: auto.starters,
        subs: auto.subs,
        captainId: auto.starters[0]?.playerId ?? null,
        updatedAt: new Date(),
      }).where(eq(S.lineups.clubId, club.id));
      const lineup = await ensureLineup(club.id);
      return Response.json({ ok: true, lineup, missing: auto.missing, squadSize: auto.squadSize });
    }

    // ---------- TRAINING ----------
    if (action === "train") {
      const { playerIds, type } = body as { playerIds: number[]; type: string };
      const t = TRAINING_TYPES.find((x) => x.id === type);
      if (!t) return Response.json({ error: "نوع تمرین نامعتبر" }, { status: 400 });
      const squad = await getClubPlayers(club.id);
      const targets = squad.filter((p) => playerIds?.includes(p.id) && p.injuryDays <= 0);
      if (targets.length === 0) return Response.json({ error: "بازیکنی برای تمرین انتخاب نشده" }, { status: 400 });
      const costPer = 10000;
      const cost = costPer * targets.length;
      if (club.balance < cost) return Response.json({ error: "موجودی کافی نیست" }, { status: 400 });

      const trainingLevel = fac.training ?? 1;
      const fitnessBonus = staffBonus("fitness");
      const results: { id: number; name: string; gain: string; fitness: number; injured: boolean }[] = [];

      for (const p of targets) {
        const skills = { ...(p.skills as Record<string, number>) };
        const attrMap: Record<string, string[]> = {
          pace: ["pace"], strength: ["physical", "stamina"], shooting: ["shooting"],
          passing: ["passing", "vision"], dribbling: ["dribbling"], defending: ["defending", "heading"],
          goalkeeping: ["goalkeeping"], tactics: [],
        };
        const attrs = attrMap[type] ?? [];
        let gainDesc = "";
        if (type === "tactics") {
          // team morale boost handled below
          gainDesc = "هماهنگی تیمی +";
        } else if (type === "goalkeeping" && p.position !== "GK") {
          gainDesc = "نامناسب برای این پست";
        } else {
          for (const a of attrs) {
            const cur = skills[a] ?? 60;
            const growth = Math.random() < 0.75 ? (Math.random() < 0.2 + trainingLevel * 0.06 ? 2 : 1) : 0;
            // young players grow faster
            const ageMul = p.age <= 21 ? 1.5 : p.age <= 25 ? 1.1 : p.age <= 29 ? 0.7 : 0.35;
            const inc = Math.round(growth * ageMul);
            skills[a] = Math.min(99, cur + inc);
            if (inc > 0) gainDesc += `${a} +${inc} `;
          }
          if (!gainDesc) gainDesc = "بدون پیشرفت محسوس";
        }
        const newOverall = calcOverall(p.position, skills);
        const improved = newOverall > p.overall;
        const fatigue = Math.max(4, Math.round(9 + Math.random() * 8 - fitnessBonus * 0.4 - trainingLevel * 0.5));
        const newFitness = Math.max(20, p.fitness - fatigue);
        // injury risk rises with fatigue
        const risk = 0.015 + (100 - newFitness) * 0.0009;
        const injured = Math.random() < risk;
        const injuryDays = injured ? 3 + Math.floor(Math.random() * 12) : 0;
        const group = p.positionGroup;
        const newValue = improved ? marketValueFor(newOverall, p.age, group) : p.marketValue;
        await db.update(S.players).set({
          skills,
          overall: Math.max(p.overall, newOverall),
          marketValue: newValue,
          fitness: newFitness,
          injuryDays: p.injuryDays + injuryDays,
          injuryType: injured ? "مصدومیت تمرینی" : p.injuryType,
          morale: Math.min(99, p.morale + (type === "tactics" ? 3 : 1)),
          updatedAt: new Date(),
        }).where(eq(S.players.id, p.id));
        results.push({ id: p.id, name: p.name, gain: gainDesc.trim(), fitness: newFitness, injured });
      }
      if (type === "tactics") {
        await db.update(S.clubs).set({ morale: Math.min(99, club.morale + 2) }).where(eq(S.clubs.id, club.id));
      }
      await addTransaction(club.id, "expense", "training", cost, `🏋️ هزینه تمرین ${t.fa} (${targets.length} بازیکن)`);
      await recomputeClub(club.id);
      return Response.json({ ok: true, results, cost });
    }

    // ---------- REST (recover fitness) ----------
    if (action === "rest") {
      const { playerIds } = body as { playerIds: number[] };
      const squad = await getClubPlayers(club.id);
      const targets = squad.filter((p) => playerIds?.includes(p.id));
      for (const p of targets) {
        await db.update(S.players).set({ fitness: Math.min(100, p.fitness + 18 + Math.floor(Math.random() * 10)) }).where(eq(S.players.id, p.id));
      }
      return Response.json({ ok: true, count: targets.length });
    }

    // ---------- HEAL (medical treatment) ----------
    if (action === "heal") {
      const { playerId } = body as { playerId: number };
      const squad = await getClubPlayers(club.id);
      const p = squad.find((x) => x.id === playerId);
      if (!p || p.injuryDays <= 0) return Response.json({ error: "بازیکن مصدوم نیست" }, { status: 400 });
      const medicalLevel = fac.medical ?? 1;
      const doctorBonus = staffBonus("doctor");
      const fullCost = Math.round(p.injuryDays * 15000 * (1 - medicalLevel * 0.08) * (1 - doctorBonus * 0.02));
      const cost = Math.max(20000, fullCost);
      if (club.balance < cost) return Response.json({ error: "موجودی کافی نیست" }, { status: 400 });
      await addTransaction(club.id, "expense", "medical", cost, `🏥 درمان ${p.name}`);
      await db.update(S.players).set({ injuryDays: 0, injuryType: "", fitness: Math.min(100, p.fitness + 10) }).where(eq(S.players.id, p.id));
      return Response.json({ ok: true, cost });
    }

    // ---------- ACADEMY SCOUT ----------
    if (action === "scout") {
      const academyLevel = fac.academy ?? 1;
      const scoutBonus = staffBonus("scout");
      const cost = Math.round(250000 * (1 + academyLevel * 0.4));
      if (club.balance < cost) return Response.json({ error: "موجودی کافی نیست" }, { status: 400 });
      const pending = await db.select().from(S.scouts).where(and(eq(S.scouts.clubId, club.id), eq(S.scouts.status, "new")));
      if (pending.length >= 3) return Response.json({ error: "ابتدا گزارش‌های استعدادیابی فعلی را بررسی کنید (حداکثر ۳)" }, { status: 400 });

      const pos = YOUTH_POS[Math.floor(Math.random() * YOUTH_POS.length)];
      const base = 55 + Math.floor(Math.random() * 10) + academyLevel * 2 + Math.floor(scoutBonus * 0.5);
      const overall = Math.max(50, Math.min(78, base + (Math.random() < 0.08 ? 6 : 0)));
      const age = 15 + Math.floor(Math.random() * 4);
      const name = `${YOUTH_FIRST[Math.floor(Math.random() * YOUTH_FIRST.length)]} ${YOUTH_LAST[Math.floor(Math.random() * YOUTH_LAST.length)]}`;
      const group = pos === "GK" ? "GK" : ["CB", "RB", "LB"].includes(pos) ? "DEF" : ["CDM", "CM", "CAM", "RM", "LM"].includes(pos) ? "MID" : "FWD";
      const value = marketValueFor(overall, age, group);
      const skills: Record<string, number> = {
        pace: overall - 3 + Math.floor(Math.random() * 7),
        shooting: overall - 3 + Math.floor(Math.random() * 7),
        passing: overall - 3 + Math.floor(Math.random() * 7),
        dribbling: overall - 3 + Math.floor(Math.random() * 7),
        defending: overall - 3 + Math.floor(Math.random() * 7),
        physical: overall - 5 + Math.floor(Math.random() * 7),
        goalkeeping: pos === "GK" ? overall : 35,
        stamina: overall - 2 + Math.floor(Math.random() * 5),
        vision: overall - 3 + Math.floor(Math.random() * 7),
        heading: overall - 3 + Math.floor(Math.random() * 7),
      };
      const ins = await db.insert(S.players).values({
        name, age, nationality: "Iran", faNationality: "ایران",
        position: pos, positionGroup: group, clubId: null,
        originalClub: "آکادمی (بازیکن خیالی)",
        shirtNumber: 30 + Math.floor(Math.random() * 69),
        overall, marketValue: value, wage: wageFor(overall, value),
        contractYears: 0, releaseClause: value * 2,
        fitness: 95, morale: 70, form: 65,
        skills, isYouth: true, photoHue: Math.floor(Math.random() * 360),
      }).returning();
      const youth = ins[0];
      const potential = Math.min(94, overall + 8 + Math.floor(Math.random() * 10));
      const report = `استعداد ${pos} با اورال ${overall} و پتانسیل حدود ${potential}. ${overall >= 68 ? "گذارش ویژه: استعداد exceptional!" : overall >= 62 ? "پتانسیل خوب برای تیم اصلی." : "نیاز به تمرین بیشتر در آکادمی."}`;
      await db.insert(S.scouts).values({ clubId: club.id, report, youthId: youth.id, status: "new" });
      await addTransaction(club.id, "expense", "academy", cost, `🔭 استعدادیابی آکادمی`);
      return Response.json({ ok: true, youth, report, potential, cost });
    }

    // ---------- PROMOTE YOUTH ----------
    if (action === "promote") {
      const { youthId } = body as { youthId: number };
      const rows = await db.select().from(S.players).where(eq(S.players.id, youthId)).limit(1);
      const youth = rows[0];
      if (!youth || !youth.isYouth || youth.clubId) return Response.json({ error: "استعداد یافت نشد" }, { status: 404 });
      const rep = await db.select().from(S.scouts).where(and(eq(S.scouts.clubId, club.id), eq(S.scouts.youthId, youthId))).limit(1);
      if (!rep[0]) return Response.json({ error: "این استعداد متعلق به آکادمی شما نیست" }, { status: 403 });
      const squad = await getClubPlayers(club.id);
      if (squad.length >= 30) return Response.json({ error: "ظرفیت تیم تکمیل است (حداکثر ۳۰ بازیکن)" }, { status: 400 });
      const signingBonus = Math.round(youth.marketValue * 0.1);
      if (club.balance < signingBonus) return Response.json({ error: "موجودی کافی برای پاداش امضا نیست" }, { status: 400 });
      await addTransaction(club.id, "expense", "wage", signingBonus, `✍️ پاداش امضای ${youth.name} (آکادمی)`);
      await db.update(S.players).set({ clubId: club.id, contractYears: 3, wage: wageFor(youth.overall, youth.marketValue) }).where(eq(S.players.id, youthId));
      await db.update(S.scouts).set({ status: "signed" }).where(eq(S.scouts.id, rep[0].id));
      await notify(user.id, club.id, "🌟 انتقال به تیم اصلی", `${youth.name} از آکادمی به تیم اصلی پیوست!`, "academy", "🌟");
      await recomputeClub(club.id);
      return Response.json({ ok: true });
    }

    // ---------- RELEASE YOUTH ----------
    if (action === "release-youth") {
      const { youthId } = body as { youthId: number };
      const rep = await db.select().from(S.scouts).where(and(eq(S.scouts.clubId, club.id), eq(S.scouts.youthId, youthId))).limit(1);
      if (!rep[0]) return Response.json({ error: "یافت نشد" }, { status: 404 });
      await db.update(S.scouts).set({ status: "released" }).where(eq(S.scouts.id, rep[0].id));
      await db.delete(S.players).where(eq(S.players.id, youthId));
      return Response.json({ ok: true });
    }

    // ---------- EXTEND CONTRACT ----------
    if (action === "extend-contract") {
      const { playerId, years } = body as { playerId: number; years: number };
      const squad = await getClubPlayers(club.id);
      const p = squad.find((x) => x.id === playerId);
      if (!p) return Response.json({ error: "بازیکن یافت نشد" }, { status: 404 });
      const y = Math.max(1, Math.min(5, Number(years) || 2));
      const bonus = Math.round(p.wage * 8 * y + p.marketValue * 0.02);
      if (club.balance < bonus) return Response.json({ error: "موجودی کافی نیست" }, { status: 400 });
      const newWage = Math.round(p.wage * (1 + 0.06 * y));
      await addTransaction(club.id, "expense", "wage", bonus, `📝 تمدید قرارداد ${p.name} (${y} سال)`);
      await db.update(S.players).set({ contractYears: p.contractYears + y, wage: newWage, morale: Math.min(99, p.morale + 8) }).where(eq(S.players.id, p.id));
      return Response.json({ ok: true, bonus, newWage });
    }

    // ---------- RELEASE PLAYER (terminate contract) ----------
    if (action === "release") {
      const { playerId } = body as { playerId: number };
      const squad = await getClubPlayers(club.id);
      const p = squad.find((x) => x.id === playerId);
      if (!p) return Response.json({ error: "بازیکن یافت نشد" }, { status: 404 });
      if (p.isYouth) return Response.json({ error: "بازیکن آکادمی را از بخش آکادمی آزاد کنید" }, { status: 400 });
      const compensation = Math.round(p.wage * 4 * Math.max(1, p.contractYears));
      if (club.balance < compensation) return Response.json({ error: "موجودی کافی برای فسخ نیست" }, { status: 400 });
      await addTransaction(club.id, "expense", "wage", compensation, `💔 فسخ قرارداد ${p.name}`);
      await db.update(S.players).set({ clubId: null, contractYears: 0, isTransferListed: false, askingPrice: null }).where(eq(S.players.id, p.id));
      // remove from lineup
      const lineup = await ensureLineup(club.id);
      if (lineup) {
        const starters = (lineup.starters as { playerId: number }[]).filter((s) => s.playerId !== p.id);
        const subs = ((lineup.subs as number[]) ?? []).filter((id) => id !== p.id);
        await db.update(S.lineups).set({ starters, subs }).where(eq(S.lineups.clubId, club.id));
      }
      await recomputeClub(club.id);
      return Response.json({ ok: true, compensation });
    }

    // ---------- HIRE / FIRE STAFF ----------
    if (action === "hire-staff") {
      const { role, name, level } = body as { role: string; name: string; level: number };
      const lvl = Math.max(1, Math.min(5, Number(level) || 1));
      const salary = lvl * 15000 + 10000;
      const signing = lvl * 50000;
      if (club.balance < signing) return Response.json({ error: "موجودی کافی نیست" }, { status: 400 });
      const existing = staffList.filter((s) => s.role === role);
      if (existing.length >= 2) return Response.json({ error: "حداکثر ۲ نفر برای هر سمت" }, { status: 400 });
      await addTransaction(club.id, "expense", "staff", signing, `💼 استخدام ${name || role}`);
      await db.insert(S.staff).values({ clubId: club.id, role, name: name || `مربی ${role}`, level: lvl, salary, effect: lvl * 2 });
      return Response.json({ ok: true });
    }
    if (action === "fire-staff") {
      const { staffId } = body as { staffId: number };
      await db.delete(S.staff).where(and(eq(S.staff.id, staffId), eq(S.staff.clubId, club.id)));
      return Response.json({ ok: true });
    }

    return Response.json({ error: "عملیات نامشخص" }, { status: 400 });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

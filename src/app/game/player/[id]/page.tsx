"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { SectionTitle, Loading, TierBadge, ProgressBar, ClubBadge } from "@/components/ui";
import { api } from "@/lib/api-client";
import { positionFa, fmtMoney } from "@/lib/game-utils";

type FullPlayer = {
  id: number; name: string; age: number; nationality: string; faNationality: string;
  position: string; positionGroup: string; clubId: number | null; originalClub: string;
  shirtNumber: number; overall: number; marketValue: number; wage: number;
  contractYears: number; releaseClause: number; fitness: number; morale: number; form: number;
  injuryDays: number; injuryType: string; suspension: number; yellowCards: number;
  goals: number; assists: number; appearances: number; avgRating: number;
  skills: Record<string, number>; isYouth: boolean; isPlaceholder: boolean; photoHue: number;
};

const SKILL_FA: Record<string, string> = {
  pace: "⚡ سرعت", shooting: "🎯 شوت", passing: "🔄 پاس", dribbling: "🌀 دریبل",
  defending: "🛡️ دفاع", physical: "💪 قدرت بدنی", goalkeeping: "🧤 دروازه‌بانی",
  stamina: "🔋 استقامت", vision: "👁️ دید بازی", heading: "✈️ بازی هوایی",
};

export default function PlayerPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<{ player: FullPlayer; club: { id: number; faName: string; shortName: string; color1: string; color2: string } | null; history: { fromClubName: string; toClubName: string; amount: number; type: string }[] } | null>(null);
  const [myClubId, setMyClubId] = useState<number | null>(null);
  const [years, setYears] = useState(2);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<typeof data>(`/api/players?id=${id}`).then(setData).catch((e) => alert((e as Error).message));
    api<{ club: { id: number } | null }>("/api/me").then((m) => setMyClubId(m.club?.id ?? null)).catch(() => {});
  }, [id]);

  const act = async (action: string, payload: object = {}, confirmMsg?: string) => {
    if (confirmMsg && !confirm(confirmMsg)) return;
    setBusy(true);
    try {
      const r = await api<{ bonus?: number; compensation?: number } & Record<string, unknown>>("/api/team", { method: "POST", body: JSON.stringify({ action, playerId: Number(id), ...payload }) });
      alert(action === "extend-contract" ? `✅ تمدید شد! پاداش: ${fmtMoney(r.bonus as number)}` : action === "release" ? `💔 فسخ شد. غرامت: ${fmtMoney(r.compensation as number)}` : "✅ انجام شد");
      const d = await api<typeof data>(`/api/players?id=${id}`);
      setData(d);
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };

  if (!data) return <Loading text="در حال بارگذاری بازیکن..." />;
  const { player: p, club, history } = data;
  const mine = myClubId != null && p.clubId === myClubId;

  return (
    <div className="space-y-3">
      <button onClick={() => router.back()} className="cl-btn-ghost px-3 py-1.5 text-xs">→ بازگشت</button>

      <div className="cl-card relative overflow-hidden p-4">
        <div className="absolute -left-12 -top-12 h-48 w-48 rounded-full opacity-25 blur-2xl" style={{ background: `hsl(${p.photoHue},60%,50%)` }} />
        <div className="flex items-center gap-3">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl text-2xl font-black text-white" style={{ background: `linear-gradient(135deg, hsl(${p.photoHue},60%,45%), hsl(${(p.photoHue + 40) % 360},65%,25%))`, border: "2px solid rgba(255,255,255,.2)" }}>
            {p.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
          </div>
          <div className="flex-1">
            <h1 className="text-lg font-black" dir="ltr" style={{ textAlign: "right" }}>{p.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <TierBadge overall={p.overall} />
              <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold">{p.position} • {positionFa(p.position)}</span>
              {p.isYouth && <span className="rounded bg-purple-500/20 px-2 py-0.5 text-[10px] font-bold text-purple-300">🌟 آکادمی (خیالی)</span>}
              {p.isPlaceholder && <span className="rounded bg-slate-500/20 px-2 py-0.5 text-[10px] font-bold text-slate-300">⏳ بازیکن موقت — دیتای واقعی به‌زودی ثبت می‌شود</span>}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">🎂 {p.age} ساله • 🌍 {p.faNationality} • 👕 شماره {p.shirtNumber}</div>
          </div>
          <div className="text-center">
            <div className="gold-text text-4xl font-black">{p.overall}</div>
            <div className="text-[9px] text-slate-400">اورال</div>
          </div>
        </div>

        <div className="mt-3">
          {club ? (
            <div className="cl-inset flex items-center gap-2 p-2">
              <ClubBadge short={club.shortName} color1={club.color1} color2={club.color2} size={30} />
              <span className="text-xs font-bold">{club.faName}</span>
              {mine && <span className="mr-auto rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold text-emerald-300">بازیکن تو ✅</span>}
            </div>
          ) : (
            <div className="cl-inset p-2 text-center text-xs font-bold text-emerald-300">{p.isYouth ? "🌟 استعداد آکادمی" : "🆓 بازیکن آزاد"}</div>
          )}
        </div>

        {(p.injuryDays > 0 || p.suspension > 0) && (
          <div className="mt-2 rounded-xl border border-red-400/30 bg-red-500/10 p-2 text-center text-[11px] text-red-300">
            {p.injuryDays > 0 && `🚑 مصدوم: ${p.injuryType || "مصدومیت"} — ${p.injuryDays} روز`}
            {p.suspension > 0 && ` 🟥 محروم: ${p.suspension} بازی`}
          </div>
        )}

        <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
          <div className="cl-inset p-2"><div className="text-[9px] text-slate-500">💰 ارزش بازار</div><div className="text-xs font-black text-emerald-300" dir="ltr">{fmtMoney(p.marketValue)}</div></div>
          <div className="cl-inset p-2"><div className="text-[9px] text-slate-500">💸 دستمزد/هفته</div><div className="text-xs font-black" dir="ltr">{fmtMoney(p.wage)}</div></div>
          <div className="cl-inset p-2"><div className="text-[9px] text-slate-500">📝 قرارداد</div><div className="text-xs font-black">{p.contractYears} سال</div></div>
        </div>
        <div className="mt-1.5 grid grid-cols-3 gap-1.5 text-center">
          <div className="cl-inset p-2"><div className="text-[9px] text-slate-500">بند فسخ</div><div className="text-xs font-black" dir="ltr">{fmtMoney(p.releaseClause)}</div></div>
          <div className="cl-inset p-2"><div className="text-[9px] text-slate-500">میانگین نمره</div><div className="text-xs font-black">⭐ {p.avgRating.toFixed(1)}</div></div>
          <div className="cl-inset p-2"><div className="text-[9px] text-slate-500">کارت زرد</div><div className="text-xs font-black">🟨 {p.yellowCards}</div></div>
        </div>

        <div className="mt-3 space-y-1.5">
          <div className="flex items-center gap-2 text-[11px]"><span className="w-16 text-slate-400">🔋 آمادگی</span><div className="flex-1"><ProgressBar value={p.fitness} color={p.fitness > 70 ? "#10b981" : "#f59e0b"} /></div><span className="w-8 text-left">{p.fitness}</span></div>
          <div className="flex items-center gap-2 text-[11px]"><span className="w-16 text-slate-400">🔥 روحیه</span><div className="flex-1"><ProgressBar value={p.morale} color="#60a5fa" /></div><span className="w-8 text-left">{p.morale}</span></div>
          <div className="flex items-center gap-2 text-[11px]"><span className="w-16 text-slate-400">📈 فرم</span><div className="flex-1"><ProgressBar value={p.form} color="#a78bfa" /></div><span className="w-8 text-left">{p.form}</span></div>
        </div>
      </div>

      <div className="cl-card p-3">
        <SectionTitle icon="🛠️" title="ویژگی‌های فنی" />
        <div className="grid grid-cols-1 gap-1.5">
          {Object.entries(SKILL_FA).map(([k, fa]) => (
            <div key={k} className="flex items-center gap-2 text-[11px]">
              <span className="w-28 text-slate-300">{fa}</span>
              <div className="flex-1"><ProgressBar value={p.skills?.[k] ?? 60} color={(p.skills?.[k] ?? 0) >= 85 ? "#f5c518" : "#10b981"} /></div>
              <span className="w-7 text-left font-black">{p.skills?.[k] ?? "—"}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="cl-card p-3">
        <SectionTitle icon="📊" title="آمار فصل" />
        <div className="grid grid-cols-4 gap-1.5 text-center">
          <div className="cl-inset p-2"><div className="text-lg font-black">{p.appearances}</div><div className="text-[9px] text-slate-500">بازی</div></div>
          <div className="cl-inset p-2"><div className="text-lg font-black text-emerald-300">{p.goals}</div><div className="text-[9px] text-slate-500">گل</div></div>
          <div className="cl-inset p-2"><div className="text-lg font-black text-sky-300">{p.assists}</div><div className="text-[9px] text-slate-500">پاس گل</div></div>
          <div className="cl-inset p-2"><div className="text-lg font-black text-amber-300">{p.avgRating.toFixed(1)}</div><div className="text-[9px] text-slate-500">نمره</div></div>
        </div>
      </div>

      {mine && (
        <div className="cl-card space-y-2 p-3">
          <SectionTitle icon="📝" title="مدیریت قرارداد" />
          <div className="flex items-center gap-2">
            <span className="text-[11px]">تمدید:</span>
            {[1, 2, 3, 4, 5].map((y) => (
              <button key={y} onClick={() => setYears(y)} className={`h-8 w-8 rounded-lg text-xs font-black ${years === y ? "bg-emerald-500 text-black" : "bg-white/10"}`}>{y}</button>
            ))}
            <span className="text-[11px] text-slate-400">سال</span>
          </div>
          <button onClick={() => act("extend-contract", { years })} disabled={busy} className="cl-btn w-full py-2.5 text-xs">📝 تمدید قرارداد ({years} سال)</button>
          <button onClick={() => act("release", {}, `فسخ قرارداد ${p.name}؟ غرامت پرداخت می‌شود!`)} disabled={busy} className="cl-btn-danger w-full py-2 text-xs">💔 فسخ قرارداد</button>
        </div>
      )}

      {!mine && p.clubId && (
        <button onClick={() => router.push("/game/market")} className="cl-btn w-full py-2.5 text-sm">📩 پیشنهاد خرید از بازار 🔄</button>
      )}
      {!mine && !p.clubId && !p.isYouth && (
        <button onClick={() => router.push("/game/market")} className="cl-btn w-full py-2.5 text-sm">✍️ جذب از بخش بازیکنان آزاد</button>
      )}

      {history.length > 0 && (
        <div className="cl-card p-3">
          <SectionTitle icon="🗞️" title="تاریخچه انتقالات" />
          {history.map((h, i) => (
            <div key={i} className="cl-inset mb-1 p-2 text-[11px]">{h.fromClubName} ← {h.toClubName} • {fmtMoney(h.amount)}</div>
          ))}
        </div>
      )}
    </div>
  );
}

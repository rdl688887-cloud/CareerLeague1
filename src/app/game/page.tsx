"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SectionTitle, Stat, MatchCard, Loading, ClubBadge, ProgressBar, type MatchFull } from "@/components/ui";
import { api, haptic } from "@/lib/api-client";
import { fmtMoney, fmtNum } from "@/lib/game-utils";

type MeData = {
  user: { id: number; firstName: string; xp: number; level: number; coins: number; vipUntil: string | null; dailyStreak: number; title: string };
  club: {
    id: number; faName: string; name: string; shortName: string; color1: string; color2: string;
    balance: number; marketValue: number; power: number; fans: number; reputation: number;
    wins: number; draws: number; losses: number; goalsFor: number; goalsAgainst: number; points: number;
    trophies: number; morale: number; stadium: string; capacity: number; city: string; faCountry: string; faLeague: string;
  } | null;
  nextMatch: MatchFull | null;
  lastResults: MatchFull[];
  rank: number;
  squadSize: number;
  unread: number;
  standing: { position: number; total: number; row: { played: number; won: number; drawn: number; lost: number; points: number } | null } | null;
  season: { number: number; name: string; endDate: string } | null;
  canClaimDaily: boolean;
};

const QUICK = [
  { href: "/game/team", icon: "📋", label: "ترکیب" },
  { href: "/game/market", icon: "🔄", label: "بازار" },
  { href: "/game/team?tab=train", icon: "🏋️", label: "تمرین" },
  { href: "/game/club?tab=finance", icon: "💰", label: "مالی" },
  { href: "/game/club?tab=stadium", icon: "🏟️", label: "ورزشگاه" },
  { href: "/game/team?tab=academy", icon: "🌟", label: "آکادمی" },
  { href: "/game/more?tab=shop", icon: "🛍️", label: "فروشگاه" },
  { href: "/game/more?tab=rank", icon: "🌍", label: "رتبه‌بندی" },
];

export default function HomePage() {
  const router = useRouter();
  const [me, setMe] = useState<MeData | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState<{ coins: number; cash: number; streak: number } | null>(null);

  useEffect(() => {
    api<MeData>("/api/me").then(setMe).catch((e) => alert("خطای /api/me: " + (e as Error).message));
  }, [router]);

  const claimDaily = async () => {
    setClaiming(true);
    try {
      const r = await api<{ coins: number; cash: number; streak: number }>("/api/shop", {
        method: "POST", body: JSON.stringify({ action: "claim-daily" }),
      });
      setClaimed(r);
      haptic("success");
      const m = await api<MeData>("/api/me");
      setMe(m);
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setClaiming(false);
    }
  };

  if (!me) return <Loading text="در حال بارگذاری باشگاه..." />;
  const { club } = me;
  if (!club) return <Loading />;

  const form = me.lastResults.slice(0, 5).map((m) => {
    if (m.status !== "played") return "?";
    const mine = m.home?.id === club.id ? (m.homeScore ?? 0) - (m.awayScore ?? 0) : (m.awayScore ?? 0) - (m.homeScore ?? 0);
    return mine > 0 ? "W" : mine === 0 ? "D" : "L";
  });

  return (
    <div className="space-y-3">
      {/* club header */}
      <div className="cl-card anim-fadeUp relative overflow-hidden p-4">
        <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full opacity-20 blur-2xl" style={{ background: club.color1 }} />
        <div className="flex items-center gap-3">
          <ClubBadge short={club.shortName} color1={club.color1} color2={club.color2} size={60} />
          <div className="flex-1">
            <h1 className="text-lg font-black">{club.faName}</h1>
            <div className="text-[10px] text-slate-400">📍 {club.city} • {club.faCountry} • {club.faLeague}</div>
            <div className="mt-1 flex items-center gap-1.5">
              {form.map((f, i) => (
                <span key={i} className={`flex h-5 w-5 items-center justify-center rounded text-[10px] font-black ${f === "W" ? "bg-emerald-500/25 text-emerald-300" : f === "D" ? "bg-slate-500/25 text-slate-300" : f === "L" ? "bg-red-500/25 text-red-300" : "bg-white/10 text-slate-500"}`}>
                  {f === "W" ? "✓" : f === "D" ? "=" : f === "L" ? "✕" : "•"}
                </span>
              ))}
              <span className="text-[10px] text-slate-500">فرم اخیر</span>
            </div>
          </div>
          <div className="text-center">
            <div className="text-[10px] text-slate-400">رتبه جهانی</div>
            <div className="gold-text text-2xl font-black">#{me.rank}</div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          <Stat label="موجودی" value={fmtMoney(club.balance)} icon="💰" />
          <Stat label="ارزش باشگاه" value={fmtMoney(club.marketValue)} icon="📊" />
          <Stat label="قدرت تیم" value={`⭐ ${club.power}`} icon="" />
          <Stat label="هواداران" value={fmtNum(club.fans)} icon="👥" />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          <Stat label="فصل" value={me.season?.name ?? "-"} sub={me.standing ? `لیگ: ${me.standing.position} از ${me.standing.total}` : undefined} icon="🗓️" />
          <Stat label="امتیاز" value={String(club.points)} sub={`${club.wins} برد • ${club.draws} مساوی`} icon="🏅" />
          <Stat label="روحیه" value={`${club.morale}٪`} sub={`${me.squadSize} بازیکن`} icon="🔥" />
        </div>
      </div>

      {/* daily reward */}
      {(me.canClaimDaily || claimed) && (
        <div className="cl-card anim-fadeUp anim-d1 anim-glow border-amber-400/30 p-3">
          {claimed ? (
            <div className="text-center text-xs font-bold text-amber-300">
              🎉 جایزه روز {claimed.streak} دریافت شد: 🪙 {claimed.coins} سکه + {fmtMoney(claimed.cash)} برای باشگاه!
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold">🎁 جایزه ورود روزانه آماده است! <span className="text-slate-400">(رشته: {me.user.dailyStreak} روز)</span></div>
              <button onClick={claimDaily} disabled={claiming} className="cl-btn-gold px-4 py-2 text-xs">
                {claiming ? "..." : "دریافت"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* next match */}
      <div className="anim-fadeUp anim-d1">
        <SectionTitle icon="🔜" title="مسابقه بعدی" action={<button onClick={() => router.push("/game/matches")} className="text-[11px] text-emerald-300">همه ←</button>} />
        {me.nextMatch ? (
          <MatchCard
            m={me.nextMatch}
            onClick={() => router.push("/game/matches")}
            action={
              <button
                onClick={() => router.push("/game/matches")}
                className="cl-btn w-full py-2.5 text-sm"
              >
                ⚽ رفتن به مسابقه
              </button>
            }
          />
        ) : (
          <div className="cl-card p-4 text-center text-xs text-slate-400">مسابقه‌ای باقی نمانده — فصل تمام شد! 🏁</div>
        )}
      </div>

      {/* quick access */}
      <div className="anim-fadeUp anim-d2">
        <SectionTitle icon="⚡" title="دسترسی سریع" />
        <div className="grid grid-cols-4 gap-2">
          {QUICK.map((q) => (
            <button key={q.href + q.label} onClick={() => { haptic("light"); router.push(q.href); }} className="cl-card flex flex-col items-center gap-1 py-3">
              <span className="text-2xl">{q.icon}</span>
              <span className="text-[10px] font-bold">{q.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* last results */}
      {me.lastResults.length > 0 && (
        <div className="anim-fadeUp anim-d3">
          <SectionTitle icon="📊" title="نتایج اخیر" />
          <div className="space-y-2">
            {me.lastResults.slice(0, 3).map((m) => (
              <MatchCard key={m.id} m={m} onClick={() => router.push(`/game/matches?match=${m.id}`)} />
            ))}
          </div>
        </div>
      )}

      {/* morale */}
      <div className="cl-card p-3">
        <div className="mb-1.5 flex justify-between text-[11px] text-slate-400">
          <span>🔥 روحیه باشگاه</span><span>{club.morale}٪</span>
        </div>
        <ProgressBar value={club.morale} color={club.morale > 65 ? "#10b981" : club.morale > 40 ? "#f59e0b" : "#ef4444"} />
        <div className="mt-1.5 flex justify-between text-[11px] text-slate-400">
          <span>🌟 اعتبار</span><span>{club.reputation}/۱۰۰</span>
        </div>
        <div className="mt-1"><ProgressBar value={club.reputation} color="#f5c518" /></div>
      </div>
    </div>
  );
}

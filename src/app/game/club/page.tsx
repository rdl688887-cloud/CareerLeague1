"use client";
import { Suspense, useEffect, useState } from "react";

export const dynamic = "force-dynamic";
import { useSearchParams } from "next/navigation";
import { SectionTitle, Loading, EmptyState, Stat, ProgressBar, ClubBadge } from "@/components/ui";
import { api, haptic } from "@/lib/api-client";
import { fmtMoney, fmtNum, FACILITY_INFO } from "@/lib/game-utils";

type FinanceData = {
  balance: number; wages: number; staffWages: number;
  totalIncome: number; totalExpense: number; profit: number;
  weekNet: number; dayNet: number;
  transactions: { id: number; kind: string; category: string; amount: number; description: string; createdAt: string }[];
  facilities: { key: string; fa: string; icon: string; desc: string; level: number; maxLevel: number; nextCost: number | null }[];
  sponsor: { name: string; weekly: number };
  sponsorOffers: { name: string; weekly: number }[];
  ticketPrice: number; capacity: number; canCollectShop: boolean;
};

type ClubInfo = {
  id: number; name: string; faName: string; shortName: string; color1: string; color2: string;
  city: string; faCountry: string; faLeague: string; stadium: string; capacity: number;
  balance: number; marketValue: number; power: number; fans: number; reputation: number;
  wins: number; draws: number; losses: number; goalsFor: number; goalsAgainst: number; points: number;
  trophies: number; titles: string[]; morale: number;
};

const TABS = [
  { id: "info", label: "🏟️ باشگاه" },
  { id: "stadium", label: "🏗️ امکانات" },
  { id: "finance", label: "💰 مالی" },
];

const CAT_FA: Record<string, string> = {
  ticket: "🎟️ بلیت", sponsor: "📢 اسپانسر", prize: "🏅 جایزه", transfer_in: "🔄 فروش بازیکن",
  transfer_out: "🔄 خرید بازیکن", wage: "💸 دستمزد", staff: "💼 کادر", training: "🏋️ تمرین",
  medical: "🏥 پزشکی", facility: "🏗️ امکانات", shop_daily: "🛍️ فروشگاه", academy: "🌟 آکادمی", other: "📦 سایر",
};

function ClubPageContent() {
  const params = useSearchParams();
  const [tab, setTab] = useState(params.get("tab") ?? "info");
  const [fin, setFin] = useState<FinanceData | null>(null);
  const [club, setClub] = useState<ClubInfo | null>(null);
  const [rank, setRank] = useState(0);
  const [ticket, setTicket] = useState(35);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const f = await api<FinanceData>("/api/finance");
    setFin(f);
    setTicket(f.ticketPrice);
    const me = await api<{ club: ClubInfo; rank: number }>("/api/me");
    setClub(me.club);
    setRank(me.rank);
  };

  useEffect(() => { load().catch((e) => alert((e as Error).message)); }, []);

  const post = async (action: string, payload: object = {}) => {
    setBusy(true);
    try {
      const r = await api<{ ok: boolean; amount?: number; level?: number } & Record<string, unknown>>("/api/finance", { method: "POST", body: JSON.stringify({ action, ...payload }) });
      haptic("success");
      if (action === "collect-shop") alert(`🛍️ ${fmtMoney(r.amount as number)} از فروشگاه برداشت شد!`);
      if (action === "upgrade") alert(`✅ ارتقا به سطح ${r.level} انجام شد!`);
      await load();
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };

  if (!fin || !club) return <Loading text="در حال بارگذاری باشگاه..." />;

  return (
    <div className="space-y-3">
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`cl-tab px-4 py-2 text-[11px] ${tab === t.id ? "active" : ""}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "info" && (
        <div className="space-y-2">
          <div className="cl-card relative overflow-hidden p-4 text-center">
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-20 blur-2xl" style={{ background: club.color1 }} />
            <div className="flex justify-center"><ClubBadge short={club.shortName} color1={club.color1} color2={club.color2} size={72} /></div>
            <h1 className="mt-2 text-xl font-black">{club.faName}</h1>
            <p className="text-[11px] text-slate-400" dir="ltr">{club.name}</p>
            <p className="mt-1 text-[11px] text-slate-400">📍 {club.city} • {club.faCountry} • {club.faLeague}</p>
            <p className="text-[11px] text-slate-400">🏟️ {club.stadium} • ظرفیت {fmtNum(club.capacity)}</p>
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              <Stat label="ارزش باشگاه" value={fmtMoney(club.marketValue)} icon="📊" />
              <Stat label="قدرت تیم" value={`⭐ ${club.power}`} />
              <Stat label="رتبه جهانی" value={`#${rank}`} icon="🌍" />
            </div>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              <Stat label="هواداران" value={fmtNum(club.fans)} icon="👥" />
              <Stat label="جام‌ها" value={`🏆 ${club.trophies}`} />
              <Stat label="رکورد فصل" value={`${club.wins}W ${club.draws}D ${club.losses}L`} sub={`${club.goalsFor} زده • ${club.goalsAgainst} خورده`} />
            </div>
            <div className="mt-2 text-right">
              <div className="mb-1 flex justify-between text-[11px] text-slate-400"><span>🔥 روحیه</span><span>{club.morale}٪</span></div>
              <ProgressBar value={club.morale} />
              <div className="mb-1 mt-2 flex justify-between text-[11px] text-slate-400"><span>🌟 اعتبار</span><span>{club.reputation}/۱۰۰</span></div>
              <ProgressBar value={club.reputation} color="#f5c518" />
            </div>
          </div>
          <div className="cl-card p-3">
            <SectionTitle icon="🏆" title="افتخارات" />
            {!club.titles || club.titles.length === 0 ? (
              <EmptyState icon="🏆" text="هنوز جامی نبرده‌ای — قهرمان شو!" />
            ) : (
              <div className="space-y-1">
                {club.titles.map((t, i) => <div key={i} className="cl-inset p-2 text-[11px] font-bold text-amber-200">{t}</div>)}
              </div>
            )}
          </div>
          <div className="cl-card p-3">
            <SectionTitle icon="💰" title="وضعیت مالی" />
            <div className="grid grid-cols-2 gap-1.5">
              <Stat label="موجودی" value={fmtMoney(club.balance)} />
              <Stat label="سود/زیان کل" value={`${fin.profit >= 0 ? "+" : ""}${fmtMoney(fin.profit)}`} />
            </div>
          </div>
        </div>
      )}

      {tab === "stadium" && (
        <div className="space-y-2">
          <SectionTitle icon="🏗️" title="امکانات باشگاه" />
          <p className="text-[10px] text-slate-500">💡 ارتقا = درآمد بیشتر، پیشرفت سریع‌تر، مصدومیت کمتر. هر ارتقا ارزش باشگاه را هم بالا می‌برد.</p>
          {fin.facilities.map((f) => (
            <div key={f.key} className="cl-card p-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{f.icon}</span>
                <div className="flex-1">
                  <div className="text-xs font-extrabold">{f.fa}</div>
                  <div className="text-[10px] text-slate-400">{f.desc}</div>
                  <div className="mt-1 flex gap-1" dir="ltr">
                    {Array.from({ length: f.maxLevel }).map((_, i) => (
                      <div key={i} className="h-1.5 flex-1 rounded-full" style={{ background: i < f.level ? "#f5c518" : "rgba(255,255,255,.1)" }} />
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">سطح {f.level} از {f.maxLevel}</span>
                {f.nextCost ? (
                  <button onClick={() => post("upgrade", { type: f.key })} disabled={busy} className="cl-btn px-3 py-1.5 text-[11px]">
                    ⬆️ ارتقا ({fmtMoney(f.nextCost)})
                  </button>
                ) : (
                  <span className="text-[11px] font-bold text-amber-300">MAX 🌟</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "finance" && (
        <div className="space-y-2">
          <div className="cl-card p-4 text-center">
            <div className="text-[11px] text-slate-400">💰 موجودی باشگاه</div>
            <div className="gold-text text-3xl font-black" dir="ltr">{fmtMoney(fin.balance)}</div>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              <Stat label="درآمد کل" value={fmtMoney(fin.totalIncome)} />
              <Stat label="هزینه کل" value={fmtMoney(fin.totalExpense)} />
              <Stat label="هفته اخیر" value={`${fin.weekNet >= 0 ? "+" : ""}${fmtMoney(fin.weekNet)}`} />
            </div>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              <Stat label="دستمزد بازیکنان/بازی" value={fmtMoney(fin.wages)} sub="هر مسابقه نصف هفته کسر می‌شود" />
              <Stat label="اسپانسر" value={fin.sponsor.name || "—"} sub={fin.sponsor.weekly ? `${fmtMoney(fin.sponsor.weekly)}/هفته` : "اسپانسری نداری!"} />
            </div>
          </div>

          <div className="cl-card space-y-2 p-3">
            <SectionTitle icon="🎟️" title="قیمت بلیت" />
            <div className="flex items-center gap-2">
              <input type="range" min={10} max={120} value={ticket} onChange={(e) => setTicket(Number(e.target.value))} className="flex-1 accent-emerald-500" />
              <span className="w-16 text-center text-sm font-black" dir="ltr">€{ticket}</span>
              <button onClick={() => post("set-ticket", { price: ticket })} disabled={busy} className="cl-btn px-3 py-1.5 text-xs">ثبت</button>
            </div>
            <p className="text-[10px] text-slate-500">💡 بلیت گران‌تر = درآمد بیشتر ولی تماشاگر کمتر!</p>
          </div>

          <div className="cl-card p-3">
            <SectionTitle icon="📢" title="پیشنهادهای اسپانسر امروز" />
            <div className="space-y-1.5">
              {fin.sponsorOffers.map((s, i) => (
                <div key={i} className="cl-inset flex items-center justify-between p-2 text-xs">
                  <span className="font-bold">{s.name}</span>
                  <span className="flex items-center gap-2 text-emerald-300">{fmtMoney(s.weekly)}/هفته
                    <button onClick={() => post("choose-sponsor", s)} disabled={busy} className="cl-btn px-2 py-1 text-[10px]">انتخاب</button>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button onClick={() => post("collect-shop")} disabled={busy || !fin.canCollectShop} className="cl-btn-gold w-full py-2.5 text-sm">
            {fin.canCollectShop ? "🛍️ برداشت درآمد روزانه فروشگاه" : "✅ درآمد امروز فروشگاه برداشت شده"}
          </button>

          <SectionTitle icon="📒" title="تراکنش‌های اخیر" />
          <div className="cl-card divide-y divide-white/5">
            {fin.transactions.map((t) => (
              <div key={t.id} className="flex items-center justify-between p-2.5 text-[11px]">
                <span className="flex-1">{CAT_FA[t.category] ?? "📦"} {t.description}</span>
                <span className={`font-black ${t.kind === "income" ? "text-emerald-300" : "text-red-300"}`} dir="ltr">
                  {t.kind === "income" ? "+" : "-"}{fmtMoney(t.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


export default function ClubPage() {
  return (
    <Suspense fallback={null}>
      <ClubPageContent />
    </Suspense>
  );
}

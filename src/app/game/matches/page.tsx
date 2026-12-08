"use client";
import { Suspense, useEffect, useState } from "react";

export const dynamic = "force-dynamic";
import { useSearchParams } from "next/navigation";
import { SectionTitle, Loading, EmptyState, MatchCard, Modal, ClubBadge, type MatchFull } from "@/components/ui";
import { api, haptic } from "@/lib/api-client";
import { fmtMoney, fmtNum } from "@/lib/game-utils";

type MatchesData = {
  fixtures: MatchFull[];
  results: MatchFull[];
  leagues: { id: number; name: string; faName: string; type: string }[];
  tables: Record<number, { pos: number; clubId: number; played: number; won: number; drawn: number; lost: number; gf: number; ga: number; points: number; club: { faName: string; shortName: string; color1: string; color2: string } }[]>;
  cupMatches: MatchFull[];
  scorers: { id: number; name: string; goals: number; assists: number; position: string; overall: number }[];
  myLeague: { id: number; name: string; faName: string } | null;
  scheduledCount: number;
  minRound: number;
  seasonComplete: boolean;
};

type Report = {
  homeScore: number; awayScore: number;
  events: { minute: number; type: string; team: string; playerName?: string; assistName?: string; detail?: string }[];
  goalsHome: { minute: number; scorerName: string; assistName?: string }[];
  goalsAway: { minute: number; scorerName: string; assistName?: string }[];
  possessionHome: number; possessionAway: number;
  shotsHome: number; shotsAway: number; onTargetHome: number; onTargetAway: number;
  cornersHome: number; cornersAway: number; foulsHome: number; foulsAway: number;
  ratings: Record<number, number>; motmName: string;
  injuries: { name: string; days: number; type: string }[];
  attendance: number; penalties?: [number, number]; winnerId?: number;
  homeFormation: string; awayFormation: string;
};

const TABS = [
  { id: "fixtures", label: "🔜 بازی‌ها" },
  { id: "results", label: "📊 نتایج" },
  { id: "tables", label: "🏆 جدول‌ها" },
  { id: "cup", label: "🥇 جام" },
  { id: "season", label: "🗓️ فصل" },
];

function MatchesPageContent() {
  const params = useSearchParams();
  const [tab, setTab] = useState("fixtures");
  const [data, setData] = useState<MatchesData | null>(null);
  const [busy, setBusy] = useState(false);
  const [reportMatch, setReportMatch] = useState<(MatchFull & { report: Report; incomeHome: number }) | null>(null);
  const [tableLeague, setTableLeague] = useState<number | null>(null);
  const [clubs, setClubs] = useState<{ id: number; faName: string }[]>([]);
  const [friendlyOpp, setFriendlyOpp] = useState("");
  const [seasonInfo, setSeasonInfo] = useState<{ season: { number: number; name: string; endDate: string }; total: number; played: number; complete: boolean } | null>(null);

  const load = async () => {
    const d = await api<MatchesData>("/api/matches");
    setData(d);
    if (!tableLeague && d.myLeague) setTableLeague(d.myLeague.id);
    const s = await api<typeof seasonInfo>("/api/season").catch(() => null);
    setSeasonInfo(s);
  };

  useEffect(() => {
    load().catch((e) => alert((e as Error).message));
    api<{ clubs: { id: number; faName: string }[] }>("/api/clubs").then((r) => setClubs(r.clubs)).catch(() => {});
    const mid = params.get("match");
    if (mid) openReport(Number(mid));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openReport = async (id: number) => {
    try {
      const r = await api<{ match: MatchFull & { report: Report; incomeHome: number } }>(`/api/matches?id=${id}`);
      if (r.match.status === "played" && r.match.report) setReportMatch(r.match);
      else alert("این مسابقه هنوز برگزار نشده");
    } catch (e) { alert((e as Error).message); }
  };

  const play = async (id: number) => {
    setBusy(true);
    try {
      const r = await api<{ match: MatchFull & { report: Report; incomeHome: number } }>("/api/matches", {
        method: "POST", body: JSON.stringify({ action: "play", matchId: id }),
      });
      haptic("success");
      setReportMatch(r.match);
      await load();
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };

  const [simProgress, setSimProgress] = useState<string | null>(null);

  const simRound = async () => {
    setBusy(true);
    try {
      let total = 0;
      let round = 0;
      for (let i = 0; i < 30; i++) {
        setSimProgress(`⏳ شبیه‌سازی... (${total} بازی)`);
        const r = await api<{ round: number; played: number; remaining: number; skippedMine?: number }>("/api/matches", { method: "POST", body: JSON.stringify({ action: "simulate-round", limit: 150 }) });
        round = r.round;
        total += r.played;
        if ((r.remaining ?? 0) <= (r.skippedMine ?? 0)) break;
        if (r.played === 0) break;
      }
      setSimProgress(null);
      alert(`✅ هفته ${round} شبیه‌سازی شد (${total} بازی) — بازی خودت را دستی انجام بده!`);
      await load();
    } catch (e) { setSimProgress(null); alert((e as Error).message); } finally { setBusy(false); }
  };

  const friendly = async () => {
    if (!friendlyOpp) { alert("حریف را انتخاب کن"); return; }
    setBusy(true);
    try {
      const r = await api<{ match: MatchFull & { report: Report; incomeHome: number } }>("/api/matches", {
        method: "POST", body: JSON.stringify({ action: "friendly", opponentClubId: Number(friendlyOpp) }),
      });
      setReportMatch(r.match);
      await load();
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };

  const finishSeason = async () => {
    if (!confirm("فصل به پایان برسد و جوایز توزیع شود؟")) return;
    setBusy(true);
    try {
      const r = await api<{ summary: string[]; newSeason: number }>("/api/season", { method: "POST", body: JSON.stringify({ action: "finish" }) });
      alert("🏁 فصل تمام شد!\n" + r.summary.join("\n"));
      await load();
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };

  if (!data) return <Loading text="در حال بارگذاری مسابقات..." />;

  return (
    <div className="space-y-3">
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`cl-tab px-3 py-2 text-[11px] ${tab === t.id ? "active" : ""}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "fixtures" && (
        <div className="space-y-2">
          <div className="cl-card flex items-center justify-between p-3">
            <span className="text-[11px] text-slate-400">⏳ {data.scheduledCount} بازی باقی‌مانده • هفته جاری: {data.minRound}</span>
            <button onClick={simRound} disabled={busy} className="cl-btn-ghost px-3 py-1.5 text-[11px]">{simProgress ?? "⏩ شبیه‌سازی بقیه"}</button>
          </div>
          <SectionTitle icon="🔜" title="بازی‌های پیش‌روی شما" />
          {data.fixtures.length === 0 && <EmptyState icon="🏁" text="بازی‌ای نداری! فصل تمام شده یا همه را انجام داده‌ای" />}
          {data.fixtures.slice(0, 5).map((m) => (
            <MatchCard
              key={m.id} m={m}
              action={<button onClick={() => play(m.id)} disabled={busy} className="cl-btn w-full py-2.5 text-sm">⚽ انجام مسابقه!</button>}
            />
          ))}
          {data.fixtures.length > 5 && (
            <>
              <SectionTitle icon="📅" title="بازی‌های بعدی" />
              {data.fixtures.slice(5).map((m) => <MatchCard key={m.id} m={m} />)}
            </>
          )}
          <div className="cl-card p-3">
            <SectionTitle icon="🤝" title="بازی دوستانه فوری" />
            <div className="flex gap-2">
              <select value={friendlyOpp} onChange={(e) => setFriendlyOpp(e.target.value)} className="cl-input flex-1 px-2 py-2 text-xs">
                <option value="">انتخاب حریف...</option>
                {clubs.map((c) => <option key={c.id} value={c.id}>{c.faName}</option>)}
              </select>
              <button onClick={friendly} disabled={busy} className="cl-btn px-4 py-2 text-xs">بازی کن ⚽</button>
            </div>
          </div>
        </div>
      )}

      {tab === "results" && (
        <div className="space-y-2">
          <SectionTitle icon="📊" title="نتایج شما" />
          {data.results.length === 0 && <EmptyState text="هنوز مسابقه‌ای انجام نداده‌ای" />}
          {data.results.map((m) => (
            <MatchCard key={m.id} m={m} onClick={() => openReport(m.id)} action={<button onClick={() => openReport(m.id)} className="cl-btn-ghost w-full py-1.5 text-[11px]">📋 مشاهده گزارش کامل</button>} />
          ))}
          <SectionTitle icon="👟" title="آقای گل‌ها" />
          <div className="cl-card divide-y divide-white/5">
            {data.scorers.slice(0, 8).map((s, i) => (
              <div key={s.id} className="flex items-center gap-2 p-2.5 text-xs">
                <span className="w-5 text-center font-black text-amber-300">{i + 1}</span>
                <span className="flex-1 font-bold" dir="ltr" style={{ textAlign: "right" }}>{s.name}</span>
                <span className="text-slate-400">{s.position}</span>
                <span className="font-black text-emerald-300">⚽ {s.goals}</span>
                <span className="text-slate-500">🅰️ {s.assists}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "tables" && (
        <div className="space-y-2">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {data.leagues.filter((l) => l.type === "league").map((l) => (
              <button key={l.id} onClick={() => setTableLeague(l.id)} className={`cl-tab px-3 py-1.5 text-[10px] ${tableLeague === l.id ? "active" : ""}`}>
                {l.faName}
              </button>
            ))}
          </div>
          {tableLeague && (
            <div className="cl-card overflow-hidden">
              <div className="grid grid-cols-[28px_1fr_34px_34px_34px_44px] gap-0 bg-white/5 p-2 text-center text-[9px] font-bold text-slate-400">
                <span>#</span><span className="text-right">تیم</span><span>بازی</span><span>تفاضل</span><span>برد</span><span>امتیاز</span>
              </div>
              {(data.tables[tableLeague] ?? []).map((r) => (
                <div key={r.clubId} className="grid grid-cols-[28px_1fr_34px_34px_34px_44px] items-center gap-0 border-t border-white/5 p-2 text-center text-[11px]">
                  <span className={`font-black ${r.pos <= 3 ? "text-amber-300" : "text-slate-500"}`}>{r.pos}</span>
                  <span className="flex items-center gap-1.5 truncate text-right font-bold">
                    <ClubBadge short={r.club.shortName} color1={r.club.color1} color2={r.club.color2} size={22} />
                    <span className="truncate">{r.club.faName}</span>
                  </span>
                  <span className="text-slate-400">{r.played}</span>
                  <span className="text-slate-400" dir="ltr">{r.gf - r.ga > 0 ? `+${r.gf - r.ga}` : r.gf - r.ga}</span>
                  <span className="text-slate-400">{r.won}</span>
                  <span className="font-black text-emerald-300">{r.points}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "cup" && (
        <div className="space-y-2">
          <SectionTitle icon="🏆" title="جام قهرمانان (حذفی تک‌بازی)" />
          {data.cupMatches.length === 0 && <EmptyState text="بازی جامی ثبت نشده" />}
          {data.cupMatches.map((m) => (
            <MatchCard key={m.id} m={m} onClick={() => m.status === "played" && openReport(m.id)} />
          ))}
        </div>
      )}

      {tab === "season" && seasonInfo && (
        <div className="space-y-2">
          <div className="cl-card p-4 text-center">
            <div className="text-3xl">🗓️</div>
            <h3 className="mt-1 text-base font-black">{seasonInfo.season.name}</h3>
            <p className="mt-1 text-[11px] text-slate-400">
              پیشرفت فصل: {seasonInfo.played} از {seasonInfo.total} مسابقه
            </p>
            <div className="mx-auto mt-2 h-2 max-w-[280px] overflow-hidden rounded-full bg-white/10" dir="ltr">
              <div className="h-full rounded-full bg-emerald-400" style={{ width: `${seasonInfo.total ? (seasonInfo.played / seasonInfo.total) * 100 : 0}%` }} />
            </div>
            {seasonInfo.complete ? (
              <button onClick={finishSeason} disabled={busy} className="cl-btn-gold mt-3 w-full py-3 text-sm">
                🏁 پایان فصل و توزیع جوایز
              </button>
            ) : (
              <p className="mt-3 text-[11px] text-slate-500">با پایان همه مسابقات، دکمه پایان فصل فعال می‌شود.</p>
            )}
          </div>
          <div className="cl-card p-3 text-[11px] leading-6 text-slate-400">
            🏅 جوایز لیگ: قهرمان {fmtMoney(20000000)} • نایب‌قهرمان {fmtMoney(12000000)} • سوم {fmtMoney(7000000)}
            <br />🏆 جام قهرمانان: قهرمان {fmtMoney(25000000)} • نایب‌قهرمان {fmtMoney(12000000)}
            <br />📜 با شروع فصل جدید قراردادها یک سال کم می‌شود و بازیکنان بدون قرارداد آزاد می‌شوند.
          </div>
        </div>
      )}

      {/* ============ REPORT MODAL ============ */}
      {reportMatch?.report && (
        <Modal title={`${reportMatch.competitionFa} • ${reportMatch.roundName}`} onClose={() => setReportMatch(null)}>
          <ReportView m={reportMatch} />
        </Modal>
      )}
    </div>
  );
}

function ReportView({ m }: { m: MatchFull & { report: Report; incomeHome: number } }) {
  const r = m.report;
  const won = (side: "home" | "away") =>
    side === "home" ? (m.homeScore ?? 0) > (m.awayScore ?? 0) : (m.awayScore ?? 0) > (m.homeScore ?? 0);
  const statRow = (label: string, h: number, a: number, suffix = "") => {
    const total = h + a || 1;
    return (
      <div className="mb-1.5">
        <div className="mb-0.5 flex justify-between text-[10px] text-slate-400">
          <span className="font-bold text-white">{h}{suffix}</span><span>{label}</span><span className="font-bold text-white">{a}{suffix}</span>
        </div>
        <div className="flex h-1.5 gap-1" dir="ltr">
          <div className="flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${(h / total) * 100}%`, marginLeft: "auto" }} /></div>
          <div className="flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-sky-400" style={{ width: `${(a / total) * 100}%` }} /></div>
        </div>
      </div>
    );
  };
  return (
    <div className="space-y-3">
      <div className="cl-inset p-3 text-center">
        <div className="flex items-center justify-around">
          <div className="flex flex-col items-center gap-1">
            {m.home && <ClubBadge short={m.home.shortName} color1={m.home.color1} color2={m.home.color2} size={44} />}
            <span className="max-w-[110px] truncate text-[11px] font-bold">{m.home?.faName}</span>
            {won("home") && <span>👑</span>}
          </div>
          <div>
            <div className="text-3xl font-black" dir="ltr">{m.homeScore} - {m.awayScore}</div>
            {r.penalties && <div className="text-[10px] text-amber-300">پنالتی: {r.penalties[0]} - {r.penalties[1]}</div>}
            <div className="text-[9px] text-slate-500">{r.homeFormation} | {r.awayFormation}</div>
          </div>
          <div className="flex flex-col items-center gap-1">
            {m.away && <ClubBadge short={m.away.shortName} color1={m.away.color1} color2={m.away.color2} size={44} />}
            <span className="max-w-[110px] truncate text-[11px] font-bold">{m.away?.faName}</span>
            {won("away") && <span>👑</span>}
          </div>
        </div>
        <div className="mt-2 text-[10px] text-slate-400">👥 {fmtNum(r.attendance)} تماشاگر • ⭐ بهترین بازیکن: <b className="text-amber-300" dir="ltr">{r.motmName}</b></div>
      </div>

      <div>
        <h4 className="mb-1 text-xs font-extrabold">⚽ گل‌ها</h4>
        {r.events.filter((e) => e.type === "goal").length === 0 && <p className="text-[11px] text-slate-500">گلی زده نشد!</p>}
        {r.events.filter((e) => e.type === "goal").map((e, i) => (
          <div key={i} className="cl-inset mb-1 p-2 text-[11px]">
            <b>{e.minute}′</b> ⚽ <b dir="ltr">{e.playerName}</b>
            <span className="text-slate-500"> ({e.team === "home" ? m.home?.faName : m.away?.faName})</span>
            {e.assistName && <span className="text-slate-400"> — پاس: <span dir="ltr">{e.assistName}</span></span>}
          </div>
        ))}
      </div>

      <div>
        <h4 className="mb-1 text-xs font-extrabold">📋 اتفاقات</h4>
        <div className="max-h-40 space-y-1 overflow-y-auto">
          {r.events.filter((e) => e.type !== "goal").map((e, i) => (
            <div key={i} className="cl-inset p-1.5 text-[10px] text-slate-300">
              <b>{e.minute}′</b> {e.type === "yellow" ? "🟨 کارت زرد" : e.type === "red" ? "🟥 کارت قرمز!" : "🚑 مصدومیت"} — <span dir="ltr">{e.playerName}</span>
              {e.detail && <span className="text-slate-500"> ({e.detail})</span>}
            </div>
          ))}
          {r.events.filter((e) => e.type !== "goal").length === 0 && <p className="text-[11px] text-slate-500">اتفاق خاصی نبود.</p>}
        </div>
      </div>

      <div>
        <h4 className="mb-1 text-xs font-extrabold">📊 آمار</h4>
        {statRow("مالکیت توپ", r.possessionHome, r.possessionAway, "٪")}
        {statRow("شوت", r.shotsHome, r.shotsAway)}
        {statRow("شوت در چارچوب", r.onTargetHome, r.onTargetAway)}
        {statRow("کرنر", r.cornersHome, r.cornersAway)}
        {statRow("خطا", r.foulsHome, r.foulsAway)}
      </div>

      {r.injuries.length > 0 && (
        <div className="cl-inset border-red-400/30 p-2 text-[11px] text-red-300">
          🚑 مصدومان: {r.injuries.map((x) => `${x.name} (${x.days} روز)`).join("، ")}
        </div>
      )}
      <div className="cl-inset p-2 text-center text-[11px] text-emerald-300">
        💰 درآمد بلیت میزبان: {fmtMoney(m.incomeHome)}
      </div>
    </div>
  );
}


export default function MatchesPage() {
  return (
    <Suspense fallback={null}>
      <MatchesPageContent />
    </Suspense>
  );
}

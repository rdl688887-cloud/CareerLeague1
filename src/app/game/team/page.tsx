"use client";
import { Suspense, useEffect, useState } from "react";

export const dynamic = "force-dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import {
  SectionTitle, Loading, EmptyState, PlayerRow, FormationPitch, Modal,
  type PlayerLite, type SlotInfo,
} from "@/components/ui";
import { api, haptic } from "@/lib/api-client";
import { FORMATIONS, TRAINING_TYPES, STAFF_ROLES, positionFa, fmtMoney } from "@/lib/game-utils";

type TeamData = {
  squad: (PlayerLite & { wage: number; contractYears: number; morale: number; form: number; yellowCards: number; avgRating: number; isYouth: boolean })[];
  lineup: {
    formation: string; mentality: string; starters: SlotInfo[]; subs: number[];
    captainId: number | null; penaltyId: number | null; freeKickId: number | null; cornerId: number | null;
  };
  slots: { pos: string; x: number; y: number }[];
  staff: { id: number; role: string; name: string; level: number; salary: number; effect: number }[];
  prospects: (PlayerLite & { morale: number })[];
  scoutReports: { id: number; report: string; youthId: number | null; status: string }[];
  facilities: Record<string, number>;
};

const TABS = [
  { id: "squad", label: "👥 بازیکنان" },
  { id: "lineup", label: "📋 ترکیب" },
  { id: "train", label: "🏋️ تمرین" },
  { id: "medical", label: "🏥 پزشکی" },
  { id: "academy", label: "🌟 آکادمی" },
  { id: "staff", label: "💼 کادر" },
];

function TeamPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const [tab, setTab] = useState(params.get("tab") ?? "squad");
  const [data, setData] = useState<TeamData | null>(null);
  const [busy, setBusy] = useState(false);

  // lineup editor state
  const [formation, setFormation] = useState("4-3-3");
  const [mentality, setMentality] = useState("balanced");
  const [starters, setStarters] = useState<SlotInfo[]>([]);
  const [subs, setSubs] = useState<number[]>([]);
  const [selSlot, setSelSlot] = useState<number | null>(null);
  const [pickForSubs, setPickForSubs] = useState(false);
  const [captainId, setCaptainId] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);

  // training state
  const [trainType, setTrainType] = useState("shooting");
  const [trainSel, setTrainSel] = useState<Set<number>>(new Set());
  const [trainResults, setTrainResults] = useState<{ id: number; name: string; gain: string; fitness: number; injured: boolean }[] | null>(null);

  // misc
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("");
  const [showHire, setShowHire] = useState(false);
  const [hireRole, setHireRole] = useState("head_coach");
  const [hireName, setHireName] = useState("");
  const [hireLevel, setHireLevel] = useState(2);

  const load = async () => {
    try {
      const d = await api<TeamData>("/api/team");
      setData(d);
      setFormation(d.lineup.formation);
      setMentality(d.lineup.mentality);
      setStarters(d.lineup.starters);
      setSubs(d.lineup.subs ?? []);
      setCaptainId(d.lineup.captainId);
      setDirty(false);
    } catch (e) {
      alert((e as Error).message);
    }
  };

  useEffect(() => {
    load();
    const t = params.get("tab");
    if (t) setTab(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!data) return <Loading text="در حال بارگذاری تیم..." />;
  const { squad } = data;
  const byId = new Map(squad.map((p) => [p.id, p]));

  const filtered = squad.filter((p) => {
    if (group && p.positionGroup !== group) return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  // ---------- lineup actions ----------
  const slotPos = (idx: number) => data.slots[idx]?.pos ?? "?";
  const assignPlayer = (playerId: number) => {
    if (selSlot == null && !pickForSubs) return;
    if (starters.some((s) => s.playerId === playerId) || subs.includes(playerId)) {
      alert("این بازیکن قبلاً در ترکیب است");
      return;
    }
    if (pickForSubs) {
      if (subs.length >= 7) { alert("حداکثر ۷ ذخیره"); return; }
      setSubs([...subs, playerId]);
      setPickForSubs(false);
    } else if (selSlot != null) {
      const pos = slotPos(selSlot);
      const s = data.slots[selSlot];
      setStarters([...starters.filter((x) => x.slot !== selSlot), { slot: selSlot, playerId, pos, x: s.x, y: s.y }].sort((a, b) => a.slot - b.slot));
      setSelSlot(null);
    }
    setDirty(true);
    haptic("light");
  };
  const removeStarter = (slotIdx: number) => {
    setStarters(starters.filter((x) => x.slot !== slotIdx));
    setDirty(true);
  };
  const saveLineup = async () => {
    setBusy(true);
    try {
      await api("/api/team", {
        method: "POST",
        body: JSON.stringify({ action: "save-lineup", formation, mentality, starters, subs, captainId }),
      });
      haptic("success");
      await load();
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };
  const autoLineup = async () => {
    setBusy(true);
    try {
      const r = await api<{ lineup: TeamData["lineup"]; missing: number; squadSize: number }>("/api/team", {
        method: "POST", body: JSON.stringify({ action: "auto-lineup", formation }),
      });
      setStarters(r.lineup.starters);
      setSubs(r.lineup.subs);
      setCaptainId(r.lineup.captainId);
      setDirty(false);
      haptic("success");
      if (r.missing > 0) alert(`⚠️ ${r.missing} جای خالی! فقط ${r.squadSize} بازیکن داری — از بازار بازیکن جذب کن.`);
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };

  const doTrain = async () => {
    if (trainSel.size === 0) { alert("بازیکن انتخاب کن"); return; }
    setBusy(true);
    try {
      const r = await api<{ results: typeof trainResults }>("/api/team", {
        method: "POST", body: JSON.stringify({ action: "train", playerIds: [...trainSel], type: trainType }),
      });
      setTrainResults(r.results);
      setTrainSel(new Set());
      haptic("success");
      await load();
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };

  const heal = async (id: number) => {
    setBusy(true);
    try {
      const r = await api<{ cost: number }>("/api/team", { method: "POST", body: JSON.stringify({ action: "heal", playerId: id }) });
      alert(`✅ درمان شد! هزینه: ${fmtMoney(r.cost)}`);
      await load();
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };

  const rest = async (ids: number[]) => {
    await api("/api/team", { method: "POST", body: JSON.stringify({ action: "rest", playerIds: ids }) });
    await load();
  };

  const scout = async () => {
    setBusy(true);
    try {
      const r = await api<{ youth: { name: string }; report: string; potential: number; cost: number }>("/api/team", { method: "POST", body: JSON.stringify({ action: "scout" }) });
      alert(`🔭 گزارش استعدادیاب:\n${r.youth.name}\n${r.report}\nهزینه: ${fmtMoney(r.cost)}`);
      await load();
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };

  const promote = async (id: number) => {
    if (!confirm("به تیم اصلی منتقل شود؟")) return;
    try {
      await api("/api/team", { method: "POST", body: JSON.stringify({ action: "promote", youthId: id }) });
      await load();
    } catch (e) { alert((e as Error).message); }
  };

  const hire = async () => {
    try {
      await api("/api/team", { method: "POST", body: JSON.stringify({ action: "hire-staff", role: hireRole, name: hireName || undefined, level: hireLevel }) });
      setShowHire(false);
      setHireName("");
      await load();
    } catch (e) { alert((e as Error).message); }
  };

  const playerMap = new Map(squad.map((p) => [p.id, { name: p.name, overall: p.overall, hue: p.photoHue, injured: p.injuryDays > 0 }]));
  const usedIds = new Set([...starters.map((s) => s.playerId), ...subs]);
  const candidates = squad.filter((p) => !usedIds.has(p.id)).sort((a, b) => b.overall - a.overall);
  const injured = squad.filter((p) => p.injuryDays > 0);
  const tired = squad.filter((p) => p.fitness < 60 && p.injuryDays <= 0);

  return (
    <div className="space-y-3">
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => { setTab(t.id); haptic("light"); }} className={`cl-tab px-3 py-2 text-[11px] ${tab === t.id ? "active" : ""}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ============ SQUAD ============ */}
      {tab === "squad" && (
        <div className="space-y-2">
          <div className="cl-card flex gap-2 p-2">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 جستجو..." className="cl-input flex-1 px-3 py-2 text-xs" />
            <select value={group} onChange={(e) => setGroup(e.target.value)} className="cl-input px-2 py-2 text-xs">
              <option value="">همه</option>
              <option value="GK">دروازه‌بان</option>
              <option value="DEF">مدافع</option>
              <option value="MID">هافبک</option>
              <option value="FWD">مهاجم</option>
            </select>
          </div>
          <div className="text-[11px] text-slate-400">👥 {filtered.length} بازیکن {squad.length < 18 && <span className="text-amber-300">⚠️ تیم ناقص است! از بازار بازیکن بگیر.</span>}</div>
          {filtered.map((p) => (
            <PlayerRow key={p.id} p={p} onClick={() => router.push(`/game/player/${p.id}`)} />
          ))}
          {filtered.length === 0 && <EmptyState text="بازیکنی پیدا نشد" />}
        </div>
      )}

      {/* ============ LINEUP ============ */}
      {tab === "lineup" && (
        <div className="space-y-2">
          <div className="cl-card grid grid-cols-2 gap-2 p-3">
            <div>
              <label className="mb-1 block text-[10px] text-slate-400">آرایش</label>
              <select value={formation} onChange={(e) => { setFormation(e.target.value); setDirty(true); }} className="cl-input w-full px-2 py-2 text-xs">
                {Object.values(FORMATIONS).map((f) => <option key={f.name} value={f.name}>{f.fa} — {f.style}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-slate-400">ذهنیت</label>
              <select value={mentality} onChange={(e) => { setMentality(e.target.value); setDirty(true); }} className="cl-input w-full px-2 py-2 text-xs">
                <option value="balanced">متعادل ⚖️</option>
                <option value="attacking">هجومی ⚔️</option>
                <option value="defensive">دفاعی 🛡️</option>
                <option value="counter">ضدحمله ⚡</option>
                <option value="possession">مالکانه 🎯</option>
              </select>
            </div>
          </div>

          <FormationPitch starters={starters} allSlots={data.slots} players={playerMap} selectedSlot={selSlot} onSlotClick={(i) => { setSelSlot(i); setPickForSubs(false); }} />
          <p className="text-center text-[10px] text-slate-500">روی هر پست بزن و بازیکن انتخاب کن • {starters.length}/11 اصلی • {subs.length}/7 ذخیره</p>

          {(selSlot != null || pickForSubs) && (
            <div className="cl-card max-h-64 overflow-y-auto p-2">
              <div className="mb-1 flex items-center justify-between px-1">
                <span className="text-xs font-bold">
                  {pickForSubs ? "انتخاب ذخیره" : `انتخاب بازیکن برای ${slotPos(selSlot!)} (${positionFa(slotPos(selSlot!))})`}
                </span>
                <button onClick={() => { setSelSlot(null); setPickForSubs(false); }} className="text-xs text-slate-400">✕ بستن</button>
              </div>
              {candidates.length === 0 && <EmptyState text="بازیکن آزادی نداری!" />}
              {candidates.map((p) => (
                <button key={p.id} onClick={() => assignPlayer(p.id)} className="cl-inset mb-1 flex w-full items-center justify-between p-2 text-xs">
                  <span className="font-bold" dir="ltr">{p.name}</span>
                  <span className="text-slate-400">{p.position} • ⭐{p.overall} {p.injuryDays > 0 ? "🚑" : ""}</span>
                </button>
              ))}
            </div>
          )}

          {selSlot != null && starters.some((s) => s.slot === selSlot) && (
            <button onClick={() => { removeStarter(selSlot); setSelSlot(null); }} className="cl-btn-danger w-full py-2 text-xs">حذف بازیکن از این پست 🗑️</button>
          )}

          <div className="cl-card p-3">
            <SectionTitle icon="🔄" title="نیمکت ذخیره‌ها" action={<button onClick={() => { setPickForSubs(true); setSelSlot(null); }} className="cl-btn-ghost px-2 py-1 text-[11px]">+ افزودن</button>} />
            {subs.length === 0 ? <EmptyState icon="🪑" text="ذخیره‌ای انتخاب نشده" /> : (
              <div className="space-y-1">
                {subs.map((id) => {
                  const p = byId.get(id);
                  if (!p) return null;
                  return (
                    <div key={id} className="cl-inset flex items-center justify-between p-2 text-xs">
                      <span className="font-bold" dir="ltr">{p.name}</span>
                      <span className="flex items-center gap-2 text-slate-400">{p.position} • ⭐{p.overall}
                        <button onClick={() => { setSubs(subs.filter((x) => x !== id)); setDirty(true); }} className="text-red-300">✕</button>
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="cl-card p-3">
            <SectionTitle icon="©️" title="نقش‌های ویژه" />
            <label className="mb-1 block text-[10px] text-slate-400">کاپیتان ©️</label>
            <select value={captainId ?? ""} onChange={(e) => { setCaptainId(Number(e.target.value) || null); setDirty(true); }} className="cl-input w-full px-2 py-2 text-xs">
              <option value="">—</option>
              {starters.map((s) => { const p = byId.get(s.playerId); return p ? <option key={s.playerId} value={s.playerId}>{p.name}</option> : null; })}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button onClick={autoLineup} disabled={busy} className="cl-btn-ghost py-3 text-sm">✨ ترکیب خودکار</button>
            <button onClick={saveLineup} disabled={busy || !dirty} className="cl-btn py-3 text-sm">💾 ذخیره ترکیب {dirty ? "•" : ""}</button>
          </div>
          {starters.length < 11 && <p className="text-center text-[11px] text-red-300">⚠️ ترکیب ناقص است! تیم با بازیکن کمتر ضعیف‌تر بازی می‌کند.</p>}
        </div>
      )}

      {/* ============ TRAINING ============ */}
      {tab === "train" && (
        <div className="space-y-2">
          <div className="cl-card p-3">
            <SectionTitle icon="🏋️" title="انتخاب تمرین" />
            <div className="grid grid-cols-4 gap-1.5">
              {TRAINING_TYPES.map((t) => (
                <button key={t.id} onClick={() => setTrainType(t.id)} className={`rounded-xl border p-2 text-center ${trainType === t.id ? "border-emerald-400 bg-emerald-500/15" : "border-white/10 bg-white/5"}`}>
                  <div className="text-xl">{t.icon}</div>
                  <div className="text-[9px] font-bold">{t.fa}</div>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[10px] text-slate-400">{TRAINING_TYPES.find((t) => t.id === trainType)?.desc} • هزینه هر بازیکن: €10K • تمرین خستگی می‌آورد و ریسک مصدومیت دارد!</p>
          </div>
          {trainResults && (
            <div className="cl-card border-emerald-400/30 p-3">
              <SectionTitle icon="📈" title="نتیجه تمرین" action={<button onClick={() => setTrainResults(null)} className="text-[11px] text-slate-400">✕</button>} />
              <div className="space-y-1">
                {trainResults.map((r) => (
                  <div key={r.id} className="cl-inset p-2 text-[11px]">
                    <b dir="ltr">{r.name}</b>: {r.gain} • آمادگی {r.fitness}٪ {r.injured && <span className="text-red-300">🚑 مصدوم شد!</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-400">انتخاب بازیکن ({trainSel.size})</span>
            <button onClick={() => setTrainSel(new Set(squad.filter((p) => p.injuryDays <= 0).map((p) => p.id)))} className="text-[11px] text-emerald-300">انتخاب همه سالم‌ها</button>
          </div>
          <div className="max-h-80 space-y-1 overflow-y-auto">
            {squad.filter((p) => p.injuryDays <= 0).map((p) => (
              <button
                key={p.id}
                onClick={() => { const s = new Set(trainSel); if (s.has(p.id)) s.delete(p.id); else s.add(p.id); setTrainSel(s); }}
                className={`cl-card flex w-full items-center gap-2 p-2 text-xs ${trainSel.has(p.id) ? "border-emerald-400/60" : ""}`}
              >
                <span className={`flex h-5 w-5 items-center justify-center rounded border ${trainSel.has(p.id) ? "border-emerald-400 bg-emerald-500 text-black" : "border-white/20"}`}>{trainSel.has(p.id) ? "✓" : ""}</span>
                <span className="flex-1 text-right font-bold" dir="ltr" style={{ textAlign: "right" }}>{p.name}</span>
                <span className="text-slate-400">{p.position} • ⭐{p.overall} • 🔋{p.fitness}٪</span>
              </button>
            ))}
          </div>
          <button onClick={doTrain} disabled={busy || trainSel.size === 0} className="cl-btn w-full py-3 text-sm">
            شروع تمرین ({trainSel.size} نفر • {fmtMoney(trainSel.size * 10000)})
          </button>
        </div>
      )}

      {/* ============ MEDICAL ============ */}
      {tab === "medical" && (
        <div className="space-y-2">
          <SectionTitle icon="🚑" title={`مصدومان (${injured.length})`} />
          {injured.length === 0 ? <EmptyState icon="💚" text="مصدومی نداری! خدا را شکر" /> : injured.map((p) => (
            <div key={p.id} className="cl-card flex items-center gap-2 p-3">
              <div className="flex-1">
                <div className="text-xs font-extrabold" dir="ltr" style={{ textAlign: "right" }}>{p.name}</div>
                <div className="text-[10px] text-red-300">🩹 {p.injuryDays} روز دیگر • آمادگی {p.fitness}٪</div>
              </div>
              <button onClick={() => heal(p.id)} disabled={busy} className="cl-btn px-3 py-2 text-xs">درمان سریع ⚕️</button>
            </div>
          ))}
          <SectionTitle icon="😮‍💨" title={`خسته‌ها (${tired.length})`} />
          {tired.length === 0 ? <EmptyState icon="⚡" text="همه سرحال‌اند!" /> : (
            <>
              <button onClick={() => rest(tired.map((p) => p.id))} className="cl-btn-ghost w-full py-2 text-xs">😴 استراحت همه خسته‌ها</button>
              {tired.map((p) => (
                <div key={p.id} className="cl-card flex items-center gap-2 p-2.5">
                  <div className="flex-1 text-xs font-bold" dir="ltr" style={{ textAlign: "right" }}>{p.name}</div>
                  <span className="text-[11px] text-amber-300">🔋 {p.fitness}٪</span>
                  <button onClick={() => rest([p.id])} className="cl-btn-ghost px-2 py-1 text-[11px]">استراحت</button>
                </div>
              ))}
            </>
          )}
          <p className="text-[10px] leading-5 text-slate-500">💡 مصدومیت‌ها هر مسابقه ~۳ روز بهتر می‌شوند. با «درمان سریع» فوری برمی‌گردند (هزینه بر اساس شدت + سطح مرکز پزشکی). استراحت آمادگی را برمی‌گرداند.</p>
        </div>
      )}

      {/* ============ ACADEMY ============ */}
      {tab === "academy" && (
        <div className="space-y-2">
          <div className="cl-card p-3 text-center">
            <div className="text-3xl">🌟</div>
            <h3 className="text-sm font-black">آکادمی جوانان (سطح {data.facilities.academy ?? 1})</h3>
            <p className="mt-1 text-[10px] text-slate-400">استعدادهای خیالی آکادمی — با ستاره 🌟 مشخص می‌شوند و بازیکن واقعی نیستند.</p>
            <button onClick={scout} disabled={busy} className="cl-btn-gold mt-2 w-full py-2.5 text-sm">
              🔭 استعدادیابی ({fmtMoney(Math.round(250000 * (1 + (data.facilities.academy ?? 1) * 0.4)))})
            </button>
          </div>
          <SectionTitle icon="📋" title="استعدادهای زیر نظر" />
          {data.prospects.length === 0 && <EmptyState icon="🔭" text="استعدادیابی کن تا جوانان آینده‌دار پیدا شوند" />}
          {data.prospects.map((p) => (
            <div key={p.id} className="cl-card border-purple-400/20 p-3">
              <div className="flex items-center gap-2">
                <span className="text-xl">🌟</span>
                <div className="flex-1">
                  <div className="text-xs font-extrabold">{p.name} <span className="text-[9px] text-purple-300">(خیالی/آکادمی)</span></div>
                  <div className="text-[10px] text-slate-400">{p.position} • {p.age} ساله • ⭐ {p.overall} • {fmtMoney(p.marketValue)}</div>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button onClick={() => promote(p.id)} className="cl-btn py-2 text-xs">⬆️ انتقال به تیم اصلی</button>
                <button onClick={async () => { if (confirm("آزاد شود؟")) { await api("/api/team", { method: "POST", body: JSON.stringify({ action: "release-youth", youthId: p.id }) }); load(); } }} className="cl-btn-danger py-2 text-xs">آزاد کردن</button>
              </div>
            </div>
          ))}
          {data.scoutReports.filter((r) => r.status !== "new").length > 0 && (
            <>
              <SectionTitle icon="🗂️" title="سوابق" />
              {data.scoutReports.filter((r) => r.status !== "new").map((r) => (
                <div key={r.id} className="cl-inset p-2 text-[10px] text-slate-400">{r.status === "signed" ? "✅ جذب شد" : "❌ آزاد شد"}: {r.report}</div>
              ))}
            </>
          )}
        </div>
      )}

      {/* ============ STAFF ============ */}
      {tab === "staff" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <SectionTitle icon="💼" title={`کادر فنی (${data.staff.length})`} />
            <button onClick={() => setShowHire(true)} className="cl-btn px-3 py-1.5 text-xs">+ استخدام</button>
          </div>
          {data.staff.length === 0 && <EmptyState icon="💼" text="کادری نداری — استخدام کن تا تیمت قوی‌تر شود" />}
          {data.staff.map((s) => (
            <div key={s.id} className="cl-card flex items-center gap-2 p-3">
              <span className="text-2xl">{STAFF_ROLES[s.role]?.icon ?? "💼"}</span>
              <div className="flex-1">
                <div className="text-xs font-extrabold">{s.name}</div>
                <div className="text-[10px] text-slate-400">{STAFF_ROLES[s.role]?.fa} • سطح {s.level} • اثر +{s.effect}٪ • {fmtMoney(s.salary)}/هفته</div>
              </div>
              <button onClick={async () => { if (confirm("اخراج شود؟")) { await api("/api/team", { method: "POST", body: JSON.stringify({ action: "fire-staff", staffId: s.id }) }); load(); } }} className="cl-btn-danger px-2 py-1 text-[11px]">اخراج</button>
            </div>
          ))}
          {showHire && (
            <Modal title="استخدام کادر فنی" onClose={() => setShowHire(false)}>
              <div className="space-y-2">
                <select value={hireRole} onChange={(e) => setHireRole(e.target.value)} className="cl-input w-full px-3 py-2 text-sm">
                  {Object.entries(STAFF_ROLES).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.fa} — {v.desc}</option>)}
                </select>
                <input value={hireName} onChange={(e) => setHireName(e.target.value)} placeholder="نام (اختیاری)" className="cl-input w-full px-3 py-2 text-sm" />
                <div className="flex items-center gap-2 text-xs">
                  <span>سطح:</span>
                  {[1, 2, 3, 4, 5].map((l) => (
                    <button key={l} onClick={() => setHireLevel(l)} className={`h-8 w-8 rounded-lg font-black ${hireLevel === l ? "bg-emerald-500 text-black" : "bg-white/10"}`}>{l}</button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400">هزینه امضا: {fmtMoney(hireLevel * 50000)} • حقوق هفتگی: {fmtMoney(hireLevel * 15000 + 10000)}</p>
                <button onClick={hire} className="cl-btn w-full py-2.5 text-sm">استخدام ✅</button>
              </div>
            </Modal>
          )}
        </div>
      )}

      {/* slot picker uses squad candidates modal */}
    </div>
  );
}


export default function TeamPage() {
  return (
    <Suspense fallback={null}>
      <TeamPageContent />
    </Suspense>
  );
}

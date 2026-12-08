"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loading, EmptyState } from "@/components/ui";
import { api } from "@/lib/api-client";
import { fmtMoney } from "@/lib/game-utils";

const TABS = [
  { id: "overview", label: "📊 نمای کلی" },
  { id: "users", label: "👥 کاربران" },
  { id: "clubs", label: "🏟️ باشگاه‌ها" },
  { id: "players", label: "⚽ بازیکنان" },
  { id: "matches", label: "📅 مسابقات" },
  { id: "economy", label: "💰 اقتصاد" },
  { id: "transfers", label: "🔄 نقل‌وانتقالات" },
  { id: "comms", label: "📢 اطلاع‌رسانی" },
];

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState("overview");
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  // comms form
  const [bcTitle, setBcTitle] = useState("");
  const [bcBody, setBcBody] = useState("");

  const load = async (t = tab, q = search) => {
    if (t === "comms") { setData({}); return; }
    const d = await api<Record<string, unknown>>(`/api/admin?resource=${t}&search=${encodeURIComponent(q)}`);
    setData(d);
  };

  useEffect(() => {
    load(tab).catch((e) => {
      alert((e as Error).message);
      router.push("/game");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const act = async (action: string, payload: object = {}, confirmMsg?: string) => {
    if (confirmMsg && !confirm(confirmMsg)) return;
    setBusy(true);
    try {
      const r = await api<{ warning?: string } & Record<string, unknown>>("/api/admin", { method: "POST", body: JSON.stringify({ action, ...payload }) });
      if (r.warning) alert("⚠️ " + r.warning);
      await load();
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };

  const [simMsg, setSimMsg] = useState<string | null>(null);
  const [expandMsg, setExpandMsg] = useState<string | null>(null);

  const simAllChained = async () => {
    if (!confirm("همه بازی‌های باقی‌مانده شبیه‌سازی شود؟ (ممکن است چند دقیقه طول بکشد)")) return;
    setBusy(true);
    try {
      let total = 0;
      for (let i = 0; i < 100; i++) {
        setSimMsg(`⏳ شبیه‌سازی... (${total} بازی)`);
        const r = await api<{ played: number; remaining: number }>("/api/admin", { method: "POST", body: JSON.stringify({ action: "sim-all", limit: 300 }) });
        total += r.played;
        if (r.remaining <= 0 || r.played === 0) break;
      }
      setSimMsg(null);
      alert(`✅ ${total} بازی شبیه‌سازی شد!`);
      await load();
    } catch (e) { setSimMsg(null); alert((e as Error).message); } finally { setBusy(false); }
  };

  const expandLeagues = async () => {
    if (!confirm("۳۰ لیگ نصب/به‌روزرسانی شود؟ (مدیران و فصل فعلی حفظ می‌شود)")) return;
    setBusy(true);
    try {
      setExpandMsg("⏳ در حال نصب لیگ‌ها...");
      const r = await api<{ addedClubs: number; addedPlayers: number; addedFixtures: number; clubs: number; players: number }>(
        "/api/seed", { method: "POST", body: JSON.stringify({ mode: "expand" }) }
      );
      setExpandMsg(null);
      alert(`🌍 انجام شد!\n+${r.addedClubs} باشگاه\n+${r.addedPlayers} بازیکن\n+${r.addedFixtures} مسابقه\nجمع: ${r.clubs} باشگاه، ${r.players} بازیکن`);
      await load();
    } catch (e) { setExpandMsg(null); alert((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="cl-app min-h-screen">
      <div className="mx-auto max-w-[640px] space-y-3 p-4 pb-10">
        <div className="flex items-center justify-between pt-2">
          <h1 className="text-lg font-black">👑 پنل مدیریت CareerLeague1</h1>
          <button onClick={() => router.push("/game")} className="cl-btn-ghost px-3 py-1.5 text-xs">→ بازی</button>
        </div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => { setTab(t.id); setData(null); }} className={`cl-tab px-3 py-2 text-[11px] ${tab === t.id ? "active" : ""}`}>
              {t.label}
            </button>
          ))}
        </div>

        {tab !== "overview" && tab !== "comms" && (
          <div className="flex gap-2">
            <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} placeholder="🔍 جستجو + Enter" className="cl-input flex-1 px-3 py-2 text-xs" />
            <button onClick={() => load()} className="cl-btn px-4 py-2 text-xs">🔍</button>
          </div>
        )}

        {!data ? <Loading /> : (
          <>
            {tab === "overview" && (
              <div className="grid grid-cols-2 gap-2">
                {(Object.entries({
                  "👥 کاربران": (data.users as number), "🏟️ باشگاه‌ها": (data.clubs as number),
                  "✅ دارای مدیر": (data.owned as number), "⚽ بازیکنان": (data.players as number),
                  "⏳ بازی مانده": (data.scheduled as number), "✅ بازی شده": (data.played as number),
                  "📩 پیشنهاد فعال": (data.pendingOffers as number),
                }) as [string, number][]).map(([k, v]) => (
                  <div key={k} className="cl-card p-3 text-center">
                    <div className="text-[11px] text-slate-400">{k}</div>
                    <div className="text-xl font-black">{v}</div>
                  </div>
                ))}
                <div className="cl-card col-span-2 space-y-2 p-3">
                  <button onClick={simAllChained} disabled={busy} className="cl-btn w-full py-2.5 text-xs">{simMsg ?? "⏩ شبیه‌سازی همه مسابقات"}</button>
                  <button onClick={() => act("finish-season", {}, "فصل تمام و فصل جدید ساخته شود؟")} disabled={busy} className="cl-btn-gold w-full py-2.5 text-xs">🏁 پایان فصل و شروع فصل جدید</button>
                  <button onClick={expandLeagues} disabled={busy} className="cl-btn-ghost w-full py-2.5 text-xs">{expandMsg ?? "🌍 نصب/به‌روزرسانی ۳۰ لیگ (بدون پاک شدن)"}</button>
                </div>
              </div>
            )}

            {tab === "users" && (
              <div className="space-y-1.5">
                {((data.users ?? []) as { id: number; firstName: string; username: string; telegramId: string; clubName: string; isAdmin: boolean; isBlocked: boolean; coins: number; totalLogins: number }[]).map((u) => (
                  <div key={u.id} className="cl-card p-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <b>{u.firstName} <span className="text-slate-500" dir="ltr">@{u.username || "—"}</span></b>
                      <span>{u.isAdmin ? "👑" : ""} {u.isBlocked ? "🚫" : "✅"}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">TG: {u.telegramId} • باشگاه: {u.clubName || "—"} • ورود: {u.totalLogins} • 🪙 {u.coins}</div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      <button onClick={() => act(u.isBlocked ? "unblock" : "block", { userId: u.id })} className="cl-btn-ghost px-2 py-1 text-[10px]">{u.isBlocked ? "رفع مسدودی" : "مسدود 🚫"}</button>
                      <button onClick={() => act(u.isAdmin ? "remove-admin" : "make-admin", { userId: u.id })} className="cl-btn-ghost px-2 py-1 text-[10px]">{u.isAdmin ? "لغو ادمین" : "ادمین 👑"}</button>
                      <button onClick={() => act("set-vip", { userId: u.id, days: 30 })} className="cl-btn-ghost px-2 py-1 text-[10px]">VIP 30 روزه</button>
                      <button onClick={() => act("delete-user", { userId: u.id }, `حذف ${u.firstName}؟`)} className="cl-btn-danger px-2 py-1 text-[10px]">حذف 🗑️</button>
                    </div>
                  </div>
                ))}
                {((data.users ?? []) as unknown[]).length === 0 && <EmptyState text="کاربری نیست" />}
              </div>
            )}

            {tab === "clubs" && (
              <div className="space-y-1.5">
                {((data.clubs ?? []) as { id: number; faName: string; power: number; balance: number; ownerName: string; ownerId: number | null; fans: number; points: number }[]).map((c) => (
                  <div key={c.id} className="cl-card p-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <b>{c.faName} <span className="text-slate-500">⭐{c.power} • {c.points} امتیاز</span></b>
                    </div>
                    <div className="text-[10px] text-slate-400">{fmtMoney(c.balance)} • مدیر: {c.ownerName || "🤖 هوش مصنوعی"}</div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      <button onClick={() => { const v = prompt("مبلغ واریز/برداشت (مثبت/منفی، به یورو)", "10000000"); if (v) act("funds", { clubId: c.id, amount: Number(v) }); }} className="cl-btn-ghost px-2 py-1 text-[10px]">💰 واریز/برداشت</button>
                      {c.ownerId && <button onClick={() => act("free-club", { clubId: c.id }, "مالک آزاد شود؟")} className="cl-btn-danger px-2 py-1 text-[10px]">آزادسازی باشگاه</button>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "players" && (
              <div className="space-y-1.5">
                {((data.players ?? []) as { id: number; name: string; overall: number; marketValue: number; clubName: string; injuryDays: number; position: string }[]).map((p) => (
                  <div key={p.id} className="cl-card p-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <b dir="ltr">{p.name}</b>
                      <span>⭐{p.overall} • {p.position} • {p.clubName} {p.injuryDays > 0 ? "🚑" : ""}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">{fmtMoney(p.marketValue)}</div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      <button onClick={() => { const v = prompt("اورال جدید", String(p.overall)); if (v) act("set-overall", { playerId: p.id, overall: Number(v) }); }} className="cl-btn-ghost px-2 py-1 text-[10px]">اورال</button>
                      <button onClick={() => { const v = prompt("ارزش جدید (یورو)", String(p.marketValue)); if (v) act("set-value", { playerId: p.id, value: Number(v) }); }} className="cl-btn-ghost px-2 py-1 text-[10px]">ارزش</button>
                      <button onClick={() => act("heal-player", { playerId: p.id })} className="cl-btn-ghost px-2 py-1 text-[10px]">درمان ⚕️</button>
                      <button onClick={() => { const v = prompt("شناسه باشگاه جدید (خالی = آزاد)", ""); act("move-player", { playerId: p.id, clubId: v ? Number(v) : null }); }} className="cl-btn-ghost px-2 py-1 text-[10px]">انتقال باشگاه</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "matches" && (
              <div className="space-y-2">
                <h3 className="text-xs font-black">⏳ برنامه آینده ({((data.scheduled ?? []) as unknown[]).length})</h3>
                {((data.scheduled ?? []) as { id: number; homeName: string; awayName: string; competitionFa: string; roundName: string }[]).map((m) => (
                  <div key={m.id} className="cl-inset p-2 text-[11px]">{m.homeName} 🆚 {m.awayName} <span className="text-slate-500">• {m.competitionFa} {m.roundName}</span></div>
                ))}
                <h3 className="text-xs font-black">✅ نتایج اخیر</h3>
                {((data.played ?? []) as { id: number; homeName: string; awayName: string; homeScore: number; awayScore: number }[]).map((m) => (
                  <div key={m.id} className="cl-inset flex items-center justify-between p-2 text-[11px]">
                    <span>{m.homeName} {m.homeScore} - {m.awayScore} {m.awayName}</span>
                    <button onClick={() => act("replay", { matchId: m.id }, "⚠️ نتیجه پاک و بازی قابل تکرار شود؟ (آمار برنمی‌گردد!)")} className="cl-btn-danger px-2 py-1 text-[10px]">تکرار 🔁</button>
                  </div>
                ))}
              </div>
            )}

            {tab === "economy" && (
              <div className="space-y-1">
                {((data.transactions ?? []) as { id: number; clubName: string; kind: string; amount: number; description: string }[]).map((t) => (
                  <div key={t.id} className="cl-inset flex items-center justify-between p-2 text-[11px]">
                    <span>{t.clubName} • {t.description}</span>
                    <b className={t.kind === "income" ? "text-emerald-300" : "text-red-300"} dir="ltr">{t.kind === "income" ? "+" : "-"}{fmtMoney(t.amount)}</b>
                  </div>
                ))}
              </div>
            )}

            {tab === "transfers" && (
              <div className="space-y-2">
                <h3 className="text-xs font-black">📩 پیشنهادهای اخیر</h3>
                {((data.offers ?? []) as { id: number; playerId: number; amount: number; status: string }[]).map((o) => (
                  <div key={o.id} className="cl-inset p-2 text-[11px]">بازیکن #{o.playerId} • {fmtMoney(o.amount)} • {o.status}</div>
                ))}
                <h3 className="text-xs font-black">🗞️ تاریخچه</h3>
                {((data.history ?? []) as { id: number; playerName: string; fromClubName: string; toClubName: string; amount: number }[]).map((h) => (
                  <div key={h.id} className="cl-inset p-2 text-[11px]"><span dir="ltr">{h.playerName}</span>: {h.fromClubName} ← {h.toClubName} • {fmtMoney(h.amount)}</div>
                ))}
              </div>
            )}

            {tab === "comms" && (
              <div className="space-y-2">
                <div className="cl-card space-y-2 p-3">
                  <h3 className="text-xs font-black">📢 اعلان همگانی</h3>
                  <input value={bcTitle} onChange={(e) => setBcTitle(e.target.value)} placeholder="عنوان" className="cl-input w-full px-3 py-2 text-xs" />
                  <textarea value={bcBody} onChange={(e) => setBcBody(e.target.value)} placeholder="متن..." rows={3} className="cl-input w-full px-3 py-2 text-xs" />
                  <button onClick={() => { act("broadcast", { title: bcTitle, body: bcBody }); setBcTitle(""); setBcBody(""); }} disabled={busy} className="cl-btn w-full py-2 text-xs">ارسال به همه 📢</button>
                </div>
                <div className="cl-card space-y-2 p-3">
                  <h3 className="text-xs font-black">📰 خبر جدید</h3>
                  <input id="newsTitle" placeholder="تیتر خبر" className="cl-input w-full px-3 py-2 text-xs" />
                  <textarea id="newsBody" placeholder="متن خبر..." rows={3} className="cl-input w-full px-3 py-2 text-xs" />
                  <button
                    onClick={() => {
                      const t = (document.getElementById("newsTitle") as HTMLInputElement).value;
                      const b = (document.getElementById("newsBody") as HTMLTextAreaElement).value;
                      act("add-news", { title: t, body: b });
                    }}
                    disabled={busy} className="cl-btn w-full py-2 text-xs"
                  >
                    انتشار خبر 📰
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

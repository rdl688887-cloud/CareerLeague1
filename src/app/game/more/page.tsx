"use client";
import { Suspense, useEffect, useState } from "react";

export const dynamic = "force-dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { SectionTitle, Loading, EmptyState, ClubBadge, Modal } from "@/components/ui";
import { api, haptic, clearSession } from "@/lib/api-client";
import { fmtMoney, fmtNum } from "@/lib/game-utils";

type SocialData = {
  managers: { id: number; firstName: string; username: string; level: number; title: string; club: { id: number; faName: string; shortName: string; power: number; points: number; trophies: number; color1: string; color2: string } | null }[];
  inbox: { id: number; fromUserId: number; body: string; createdAt: string; isRead: boolean; other: { id: number; firstName: string } | null }[];
  thread: { id: number; fromUserId: number; body: string; createdAt: string }[];
  challengesSent: { id: number; status: string; toClub: { faName: string } }[];
  challengesReceived: { id: number; status: string; matchId: number | null; fromClub: { faName: string; id: number } }[];
  rankings: Record<string, { id: number; faName: string; shortName: string; color1: string; color2: string; points: number; marketValue: number; balance: number; fans: number; goalsFor: number; power: number; trophies: number }[]>;
};

type ShopData = {
  products: { id: number; faName: string; description: string; price: number; kind: string; payload: Record<string, unknown> }[];
  purchases: { productId: number }[];
  missions: { id: number; title: string; desc: string; reward: { coins: number; cash: number }; progress: { cur: number; need: number; done: boolean }; claimed: boolean }[];
  coins: number; vip: boolean; vipUntil: string | null;
  streak: number; canClaimDaily: boolean; theme: string; frame: string; title: string;
};

type NotifData = {
  notifications: { id: number; title: string; body: string; icon: string; type: string; isRead: boolean; createdAt: string }[];
  news: { id: number; title: string; body: string; tag: string; createdAt: string }[];
};

const MENU = [
  { id: "rank", icon: "🌍", label: "رتبه‌بندی جهانی" },
  { id: "social", icon: "👔", label: "مدیران و پیام‌ها" },
  { id: "challenge", icon: "⚔️", label: "چالش‌ها" },
  { id: "shop", icon: "🛍️", label: "فروشگاه و VIP" },
  { id: "rewards", icon: "🎁", label: "جوایز و مأموریت‌ها" },
  { id: "notif", icon: "🔔", label: "اعلان‌ها و اخبار" },
  { id: "profile", icon: "👤", label: "پروفایل من" },
];

function MorePageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const [view, setView] = useState(params.get("tab") ?? "menu");
  const [social, setSocial] = useState<SocialData | null>(null);
  const [shop, setShop] = useState<ShopData | null>(null);
  const [notif, setNotif] = useState<NotifData | null>(null);
  const [me, setMe] = useState<{ user: { id: number; firstName: string; username: string; coins: number; xp: number; level: number; title: string; theme: string; frame: string; vipUntil: string | null; isAdmin: boolean; dailyStreak: number }; club: { faName: string } | null } | null>(null);
  // social ui
  const [q, setQ] = useState("");
  const [threadWith, setThreadWith] = useState<{ id: number; name: string } | null>(null);
  const [thread, setThread] = useState<SocialData["thread"]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const loadSocial = async (query = "") => {
    const d = await api<SocialData>(`/api/social?q=${encodeURIComponent(query)}`);
    setSocial(d);
  };
  const loadShop = async () => {
    const d = await api<ShopData>("/api/shop");
    setShop(d);
  };
  const loadNotif = async () => {
    const d = await api<NotifData>("/api/notifications");
    setNotif(d);
  };

  useEffect(() => {
    api<typeof me>("/api/me").then(setMe).catch(() => {});
    const t = params.get("tab");
    if (t && t !== "menu") setView(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (view === "rank" || view === "social" || view === "challenge") loadSocial(q).catch(() => {});
    if (view === "shop" || view === "rewards") loadShop().catch(() => {});
    if (view === "notif") loadNotif().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  const openThread = async (uid: number, name: string) => {
    const d = await api<SocialData>(`/api/social?threadWith=${uid}`);
    setThread(d.thread);
    setThreadWith({ id: uid, name });
  };

  const sendMsg = async () => {
    if (!threadWith || !msg.trim()) return;
    setBusy(true);
    try {
      await api("/api/social", { method: "POST", body: JSON.stringify({ action: "send", toUserId: threadWith.id, message: msg }) });
      setMsg("");
      await openThread(threadWith.id, threadWith.name);
      loadSocial(q).catch(() => {});
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };

  const back = () => { setView("menu"); setThreadWith(null); };

  const header = (title: string) => (
    <div className="flex items-center gap-2">
      <button onClick={back} className="cl-btn-ghost px-3 py-1.5 text-sm">→ بازگشت</button>
      <h2 className="text-sm font-black">{title}</h2>
    </div>
  );

  // ================= MENU =================
  if (view === "menu") {
    return (
      <div className="space-y-3">
        <div className="cl-card flex items-center gap-3 p-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-800 text-2xl font-black">
            {(me?.user.firstName ?? "?")[0]}
          </div>
          <div className="flex-1">
            <div className="text-sm font-black">{me?.user.firstName} {me?.user.title && <span className="text-[10px] text-amber-300">{me.user.title}</span>}</div>
            <div className="text-[11px] text-slate-400">سطح {me?.user.level ?? 1} • 🪙 {fmtNum(me?.user.coins ?? 0)} • ⚡ {me?.user.xp ?? 0} XP</div>
          </div>
          {me?.user.isAdmin && (
            <button onClick={() => router.push("/admin")} className="cl-btn-gold px-3 py-2 text-xs">👑 پنل مدیریت</button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {MENU.map((m) => (
            <button key={m.id} onClick={() => { haptic("light"); setView(m.id); }} className="cl-card flex items-center gap-2 p-4 text-right">
              <span className="text-2xl">{m.icon}</span>
              <span className="text-xs font-extrabold">{m.label}</span>
            </button>
          ))}
        </div>
        <button
          onClick={() => { clearSession(); localStorage.removeItem("cl1_demo_tid"); router.push("/"); }}
          className="cl-btn-danger w-full py-2.5 text-xs"
        >
          خروج از حساب 🚪
        </button>
      </div>
    );
  }

  // ================= RANKINGS =================
  if (view === "rank") {
    const cats = [
      { id: "byPoints", label: "🏆 بهترین باشگاه‌ها (امتیاز)", val: (c: { points: number }) => `${c.points} امتیاز` },
      { id: "byValue", label: "💎 ارزشمندترین‌ها", val: (c: { marketValue: number }) => fmtMoney(c.marketValue) },
      { id: "byWealth", label: "💰 ثروتمندترین‌ها", val: (c: { balance: number }) => fmtMoney(c.balance) },
      { id: "byFans", label: "👥 پرهوادارترین‌ها", val: (c: { fans: number }) => fmtNum(c.fans) },
      { id: "byAttack", label: "⚽ بهترین خط حمله", val: (c: { goalsFor: number }) => `${c.goalsFor} گل` },
    ];
    return (
      <div className="space-y-3">
        {header("🌍 رتبه‌بندی جهانی")}
        {!social ? <Loading /> : cats.map((cat) => (
          <div key={cat.id}>
            <SectionTitle icon="" title={cat.label} />
            <div className="cl-card divide-y divide-white/5">
              {(social.rankings[cat.id] ?? []).slice(0, 5).map((c, i) => (
                <div key={c.id} className="flex items-center gap-2 p-2.5 text-xs">
                  <span className={`w-5 text-center font-black ${i === 0 ? "text-amber-300" : i < 3 ? "text-slate-200" : "text-slate-500"}`}>{i + 1}</span>
                  <ClubBadge short={c.shortName} color1={c.color1} color2={c.color2} size={26} />
                  <span className="flex-1 font-bold">{c.faName}</span>
                  <span className="text-slate-300" dir="ltr">{cat.val(c)}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // ================= SOCIAL =================
  if (view === "social") {
    return (
      <div className="space-y-3">
        {header("👔 مدیران و پیام‌ها")}
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && loadSocial(q)} placeholder="🔍 جستجوی مدیر یا باشگاه... (Enter)" className="cl-input w-full px-3 py-2 text-xs" />
        {!social ? <Loading /> : (
          <>
            <SectionTitle icon="💬" title="گفتگوهای اخیر" />
            {social.inbox.length === 0 && <EmptyState icon="💬" text="گفتگویی نداری" />}
            {social.inbox.slice(0, 5).map((m) => (
              <button key={m.id} onClick={() => m.other && openThread(m.other.id, m.other.firstName)} className="cl-card flex w-full items-center gap-2 p-2.5 text-right">
                <span className="text-xl">👤</span>
                <span className="flex-1 truncate text-xs"><b>{m.other?.firstName}</b><br /><span className="text-slate-400">{m.body.slice(0, 40)}</span></span>
                {!m.isRead && <span className="h-2 w-2 rounded-full bg-emerald-400" />}
              </button>
            ))}
            <SectionTitle icon="👔" title="مدیران" />
            {social.managers.slice(0, 20).map((m) => (
              <div key={m.id} className="cl-card flex items-center gap-2 p-2.5">
                {m.club ? <ClubBadge short={m.club.shortName} color1={m.club.color1} color2={m.club.color2} size={34} /> : <span className="text-2xl">👤</span>}
                <div className="flex-1">
                  <div className="text-xs font-extrabold">{m.firstName} {m.title && <span className="text-[9px] text-amber-300">{m.title}</span>}</div>
                  <div className="text-[10px] text-slate-400">{m.club ? `${m.club.faName} • ⭐${m.club.power} • 🏆${m.club.trophies}` : "بدون باشگاه"}</div>
                </div>
                <button onClick={() => openThread(m.id, m.firstName)} className="cl-btn-ghost px-2 py-1.5 text-[11px]">💬 پیام</button>
                {m.club && <button onClick={async () => { try { await api("/api/social", { method: "POST", body: JSON.stringify({ action: "challenge", toClubId: m.club!.id }) }); alert("⚔️ چالش ارسال شد!"); } catch (e) { alert((e as Error).message); } }} className="cl-btn px-2 py-1.5 text-[11px]">⚔️ چالش</button>}
              </div>
            ))}
          </>
        )}
        {threadWith && (
          <Modal title={`💬 ${threadWith.name}`} onClose={() => setThreadWith(null)}>
            <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {thread.map((t) => (
                <div key={t.id} className={`max-w-[85%] rounded-xl p-2 text-xs ${t.fromUserId === me?.user.id ? "mr-auto bg-emerald-600/30" : "bg-white/10"}`}>
                  {t.body}
                </div>
              ))}
              {thread.length === 0 && <EmptyState text="هنوز پیامی نیست — شروع کن!" />}
            </div>
            <div className="mt-2 flex gap-2">
              <input value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendMsg()} placeholder="بنویس..." className="cl-input flex-1 px-3 py-2 text-xs" />
              <button onClick={sendMsg} disabled={busy} className="cl-btn px-4 py-2 text-xs">➤</button>
            </div>
          </Modal>
        )}
      </div>
    );
  }

  // ================= CHALLENGES =================
  if (view === "challenge") {
    return (
      <div className="space-y-3">
        {header("⚔️ چالش‌های دوستانه")}
        {!social ? <Loading /> : (
          <>
            <SectionTitle icon="📥" title="دریافتی" />
            {social.challengesReceived.filter((c) => c.status === "pending").length === 0 && <EmptyState text="چالش فعالی نداری" />}
            {social.challengesReceived.filter((c) => c.status === "pending").map((c) => (
              <div key={c.id} className="cl-card p-3">
                <p className="text-xs">⚔️ <b>{c.fromClub.faName}</b> تو را به بازی دوستانه دعوت کرد!</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button onClick={async () => { const r = await api<{ matchId: number }>("/api/social", { method: "POST", body: JSON.stringify({ action: "respond-challenge", challengeId: c.id, accept: true }) }); alert("✅ قبول شد! به صفحه مسابقات برو و بازی کن."); router.push("/game/matches"); }} className="cl-btn py-2 text-xs">✅ قبول</button>
                  <button onClick={async () => { await api("/api/social", { method: "POST", body: JSON.stringify({ action: "respond-challenge", challengeId: c.id, accept: false }) }); loadSocial(q); }} className="cl-btn-danger py-2 text-xs">❌ رد</button>
                </div>
              </div>
            ))}
            <SectionTitle icon="📤" title="ارسالی" />
            {social.challengesSent.length === 0 && <EmptyState text="چالشی نفرستاده‌ای" />}
            {social.challengesSent.map((c) => (
              <div key={c.id} className="cl-inset p-2.5 text-[11px]">⚔️ به {c.toClub.faName} — {c.status === "pending" ? "⏳ در انتظار" : c.status}</div>
            ))}
          </>
        )}
      </div>
    );
  }

  // ================= SHOP =================
  if (view === "shop") {
    const owned = new Set((shop?.purchases ?? []).map((p) => p.productId));
    const ownedThemes = (shop?.products ?? []).filter((p) => p.kind === "theme" && owned.has(p.id)).map((p) => String(p.payload.theme));
    const ownedFrames = (shop?.products ?? []).filter((p) => p.kind === "frame" && owned.has(p.id)).map((p) => String(p.payload.frame));
    return (
      <div className="space-y-3">
        {header("🛍️ فروشگاه و VIP")}
        {!shop ? <Loading /> : (
          <>
            <div className="cl-card anim-glow p-3 text-center">
              <div className="text-2xl">👑</div>
              {shop.vip ? (
                <p className="text-xs font-bold text-amber-300">VIP فعال تا {new Date(shop.vipUntil!).toLocaleDateString("fa-IR")}</p>
              ) : (
                <p className="text-xs text-slate-400">VIP نداری — با VIP پاداش دوبرابر و نشان ویژه بگیر!</p>
              )}
              <p className="mt-1 text-[11px] text-amber-200">🪙 موجودی: {fmtNum(shop.coins)} سکه</p>
              <p className="mt-1 text-[10px] text-slate-500">⚖️ هیچ خریدی برد مسابقه را تضمین نمی‌کند — فقط رفاهی و تزئینی.</p>
            </div>
            {(["emerald", ...ownedThemes].length > 0) && (
              <div className="cl-card p-3">
                <SectionTitle icon="🎨" title="تم گرافیکی" />
                <div className="flex gap-2">
                  {(["emerald", ...ownedThemes]).map((t) => (
                    <button key={t} onClick={async () => { await api("/api/shop", { method: "POST", body: JSON.stringify({ action: "apply", kind: "theme", value: t }) }); alert("✅ تم اعمال شد!"); loadShop(); }} className={`cl-tab px-3 py-1.5 text-[11px] ${shop.theme === t ? "active" : ""}`}>{t}</button>
                  ))}
                </div>
                {(["none", ...ownedFrames]).length > 0 && (
                  <>
                    <div className="mt-2"><SectionTitle icon="🖼️" title="قاب پروفایل" /></div>
                    <div className="flex gap-2">
                      {(["none", ...ownedFrames]).map((f) => (
                        <button key={f} onClick={async () => { await api("/api/shop", { method: "POST", body: JSON.stringify({ action: "apply", kind: "frame", value: f }) }); loadShop(); }} className={`cl-tab px-3 py-1.5 text-[11px] ${shop.frame === f ? "active" : ""}`}>{f}</button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
            <div className="space-y-2">
              {shop.products.map((p) => (
                <div key={p.id} className="cl-card flex items-center gap-2 p-3">
                  <span className="text-2xl">{p.kind === "vip" ? "👑" : p.kind === "theme" ? "🎨" : p.kind === "frame" ? "🖼️" : p.kind === "analytics" ? "📊" : "🎖️"}</span>
                  <div className="flex-1">
                    <div className="text-xs font-extrabold">{p.faName}</div>
                    <div className="text-[10px] text-slate-400">{p.description}</div>
                  </div>
                  {owned.has(p.id) && p.kind !== "vip" ? (
                    <span className="text-[11px] font-bold text-emerald-300">✅ داری</span>
                  ) : (
                    <button
                      onClick={async () => { try { await api("/api/shop", { method: "POST", body: JSON.stringify({ action: "purchase", productId: p.id }) }); haptic("success"); alert("✅ خرید شد!"); loadShop(); } catch (e) { alert((e as Error).message); } }}
                      className="cl-btn-gold px-3 py-1.5 text-[11px]"
                    >
                      🪙 {p.price}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  // ================= REWARDS =================
  if (view === "rewards") {
    return (
      <div className="space-y-3">
        {header("🎁 جوایز و مأموریت‌ها")}
        {!shop ? <Loading /> : (
          <>
            <div className="cl-card p-4 text-center">
              <div className="text-3xl">🎁</div>
              <p className="mt-1 text-xs font-bold">رشته ورود: {shop.streak} روز 🔥</p>
              {shop.canClaimDaily ? (
                <button onClick={async () => { const r = await api<{ coins: number; cash: number; streak: number }>("/api/shop", { method: "POST", body: JSON.stringify({ action: "claim-daily" }) }); alert(`🎉 🪙 ${r.coins} سکه + ${fmtMoney(r.cash)}!`); loadShop(); }} className="cl-btn-gold mt-2 w-full py-2.5 text-sm">دریافت جایزه امروز 🎁</button>
              ) : (
                <p className="mt-2 text-[11px] text-emerald-300">✅ جایزه امروز گرفته شده — فردا برگرد!</p>
              )}
              {shop.vip && <p className="mt-1 text-[10px] text-amber-300">👑 پاداش تو دوبرابر است!</p>}
            </div>
            <SectionTitle icon="🎯" title="مأموریت‌ها" />
            {shop.missions.map((m) => (
              <div key={m.id} className="cl-card p-3">
                <div className="flex items-center justify-between">
                  <b className="text-xs">{m.title}</b>
                  {m.claimed ? <span className="text-[11px] text-emerald-300">✅ گرفته شده</span> : m.progress.done ? <span className="text-[11px] text-amber-300">آماده دریافت! 🎉</span> : <span className="text-[11px] text-slate-400">{m.progress.cur}/{m.progress.need}</span>}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">{m.desc}</p>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10" dir="ltr">
                  <div className="h-full rounded-full bg-emerald-400" style={{ width: `${Math.min(100, (m.progress.cur / m.progress.need) * 100)}%` }} />
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-[10px] text-amber-200">🪙 {m.reward.coins}{m.reward.cash > 0 && ` + ${fmtMoney(m.reward.cash)}`}</span>
                  {!m.claimed && m.progress.done && (
                    <button onClick={async () => { await api("/api/shop", { method: "POST", body: JSON.stringify({ action: "claim-mission", missionId: m.id }) }); haptic("success"); loadShop(); }} className="cl-btn px-3 py-1 text-[11px]">دریافت 🎁</button>
                  )}
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    );
  }

  // ================= NOTIFICATIONS =================
  if (view === "notif") {
    return (
      <div className="space-y-3">
        {header("🔔 اعلان‌ها و اخبار")}
        {!notif ? <Loading /> : (
          <>
            <div className="flex items-center justify-between">
              <SectionTitle icon="🔔" title={`اعلان‌ها (${notif.notifications.filter((n) => !n.isRead).length} خوانده‌نشده)`} />
              <button onClick={async () => { await api("/api/notifications", { method: "POST", body: JSON.stringify({ all: true }) }); loadNotif(); }} className="text-[11px] text-emerald-300">خواندن همه ✓✓</button>
            </div>
            {notif.notifications.length === 0 && <EmptyState text="اعلانی نیست" />}
            <div className="max-h-80 space-y-1.5 overflow-y-auto">
              {notif.notifications.slice(0, 20).map((n) => (
                <div key={n.id} className={`cl-card p-2.5 ${n.isRead ? "opacity-60" : ""}`}>
                  <div className="text-xs font-extrabold">{n.icon} {n.title}</div>
                  <div className="mt-0.5 whitespace-pre-line text-[11px] text-slate-400">{n.body}</div>
                </div>
              ))}
            </div>
            <SectionTitle icon="📰" title="اخبار جهان فوتبال" />
            {notif.news.map((n) => (
              <div key={n.id} className="cl-card p-3">
                <div className="text-xs font-extrabold">{n.title}</div>
                <div className="mt-1 text-[11px] leading-5 text-slate-400">{n.body}</div>
              </div>
            ))}
          </>
        )}
      </div>
    );
  }

  // ================= PROFILE =================
  return (
    <div className="space-y-3">
      {header("👤 پروفایل من")}
      {!me ? <Loading /> : (
        <>
          <div className="cl-card p-4 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-800 text-3xl font-black" style={{ border: me.user.frame === "gold" ? "3px solid #f5c518" : me.user.frame === "diamond" ? "3px solid #67e8f9" : "2px solid rgba(255,255,255,.2)" }}>
              {me.user.firstName[0]}
            </div>
            <h3 className="mt-2 text-base font-black">{me.user.firstName} {me.user.title}</h3>
            <p className="text-[11px] text-slate-400" dir="ltr">@{me.user.username || "—"}</p>
            <p className="mt-1 text-[11px] text-slate-400">🏟️ {me.club?.faName ?? "بدون باشگاه"} • سطح {me.user.level} • ⚡ {me.user.xp} XP</p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              <div className="cl-inset p-2"><div className="text-[9px] text-slate-500">سکه</div><div className="text-sm font-black text-amber-300">🪙 {fmtNum(me.user.coins)}</div></div>
              <div className="cl-inset p-2"><div className="text-[9px] text-slate-500">رشته ورود</div><div className="text-sm font-black">🔥 {me.user.dailyStreak}</div></div>
              <div className="cl-inset p-2"><div className="text-[9px] text-slate-500">VIP</div><div className="text-sm font-black">{me.user.vipUntil && new Date(me.user.vipUntil) > new Date() ? "👑 فعال" : "—"}</div></div>
            </div>
            {me.user.isAdmin && (
              <button onClick={() => router.push("/admin")} className="cl-btn-gold mt-3 w-full py-2.5 text-sm">👑 ورود به پنل مدیریت</button>
            )}
          </div>
          <button onClick={() => { clearSession(); router.push("/"); }} className="cl-btn-danger w-full py-2.5 text-xs">خروج از حساب 🚪</button>
        </>
      )}
    </div>
  );
}


export default function MorePage() {
  return (
    <Suspense fallback={null}>
      <MorePageContent />
    </Suspense>
  );
}

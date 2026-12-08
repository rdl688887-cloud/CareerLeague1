"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTelegram } from "@/components/ui";
import { api, setSessionUserId, getSessionUserId, getTelegramInitData, getTelegramUserFallback } from "@/lib/api-client";

export default function LandingPage() {
  useTelegram();
  const router = useRouter();
  const [status, setStatus] = useState("آماده‌سازی...");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<"rules" | "guide" | "support" | null>(null);
  const [demoName, setDemoName] = useState("");

  useEffect(() => {
    (async () => {
      try {
        setStatus("بررسی دیتابیس...");
        const s = await api<{ seeded: boolean }>("/api/seed");
        if (!s.seeded) {
          setStatus("نصب دیتابیس فوتبال (باشگاه‌ها و بازیکنان واقعی)...");
          await api("/api/seed", { method: "POST" });
        }
        setStatus("آماده!");
        setReady(true);
        // resume session
        if (getSessionUserId()) {
          try {
            const me = await api<{ user: { clubId: number | null } }>("/api/me");
            router.push(me.user.clubId ? "/game" : "/clubs");
          } catch { /* stay */ }
        }
      } catch (e) {
        setStatus("خطا در اتصال: " + (e as Error).message);
      }
    })();
  }, [router]);

  const enter = async () => {
    if (busy || !ready) return;
    setBusy(true);
    try {
      const tg = getTelegramUserFallback();
      let telegramId = tg?.telegramId;
      let firstName = tg?.firstName ?? "";
      let username = tg?.username ?? "";
      let photoUrl = tg?.photoUrl ?? "";
      if (!telegramId) {
        // demo mode (outside telegram)
        let demo = localStorage.getItem("cl1_demo_tid");
        if (!demo) {
          demo = "demo_" + Math.random().toString(36).slice(2, 10);
          localStorage.setItem("cl1_demo_tid", demo);
        }
        telegramId = demo;
        firstName = demoName.trim() || "مدیر " + demo.slice(-4);
      }
      const res = await api<{ user: { id: number; clubId: number | null } }>("/api/auth", {
        method: "POST",
        body: JSON.stringify({ initData: getTelegramInitData(), telegramId, firstName, username, photoUrl }),
      });
      setSessionUserId(res.user.id);
      router.push(res.user.clubId ? "/game" : "/clubs");
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cl-app">
      <div className="relative mx-auto min-h-screen max-w-[520px] overflow-hidden">
        {/* hero */}
        <div className="relative h-[46vh] min-h-[340px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/stadium.jpg" alt="stadium" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-[#04120c]" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-center">
            <div className="anim-floaty mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-2xl text-4xl" style={{ background: "linear-gradient(135deg,#10b981,#065f46)", boxShadow: "0 10px 40px rgba(16,185,129,.5)", border: "2px solid #f5c51866" }}>
              ⚽
            </div>
            <h1 className="text-4xl font-black tracking-tight" dir="ltr">
              <span className="gold-text">CareerLeague1</span>
            </h1>
            <p className="mt-1 text-sm font-bold text-emerald-200">مدیریت فوتبال • نسخه مینی‌اپ تلگرام</p>
          </div>
        </div>

        <div className="space-y-3 p-5">
          <div className="cl-card anim-fadeUp p-4 text-center">
            <p className="text-xs leading-6 text-slate-300">
              باشگاه واقعی‌ات را انتخاب کن، ترکیب بچین،
              <br />در لیگ و جام قهرمانان بجنگ و <b className="text-amber-300">قهرمان جهان</b> شو 🏆
            </p>
            <div className="mt-3 flex items-center justify-center gap-2 text-[10px] text-slate-400">
              <span className="cl-inset px-2 py-1">✅ ۴۸۸ باشگاه • ۳۰ لیگ</span>
              <span className="cl-inset px-2 py-1">✅ ۱۲۰۰+ بازیکن واقعی</span>
              <span className="cl-inset px-2 py-1">✅ موتور شبیه‌سازی</span>
            </div>
          </div>

          <div className="cl-card anim-fadeUp anim-d1 p-3">
            <label className="mb-1 block text-[11px] text-slate-400">نام مدیریتی (حالت نمایشی)</label>
            <input
              value={demoName}
              onChange={(e) => setDemoName(e.target.value)}
              placeholder="مثلاً: فرگوسنِ ایران 😄"
              className="cl-input w-full px-3 py-2.5 text-sm"
            />
          </div>

          <button onClick={enter} disabled={!ready || busy} className="cl-btn-gold anim-fadeUp anim-d2 w-full py-4 text-lg">
            {busy ? "⏳ در حال ورود..." : ready ? "🚀 ورود به بازی" : `⏳ ${status}`}
          </button>
          {!ready && <p className="text-center text-[11px] text-slate-500">{status}</p>}

          <div className="anim-fadeUp anim-d3 grid grid-cols-3 gap-2">
            <button onClick={() => setModal("rules")} className="cl-btn-ghost py-2.5 text-xs">📜 قوانین</button>
            <button onClick={() => setModal("guide")} className="cl-btn-ghost py-2.5 text-xs">📖 راهنما</button>
            <button onClick={() => setModal("support")} className="cl-btn-ghost py-2.5 text-xs">🛟 پشتیبانی</button>
          </div>

          <p className="pt-2 text-center text-[10px] leading-5 text-slate-600">
            با ورود، هر حساب تلگرام فقط یک تیم دارد.
            <br />داده‌های بازیکنان جهت شبیه‌سازی ورزشی استفاده می‌شود.
          </p>
        </div>

        {modal && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70" onClick={() => setModal(null)}>
            <div className="cl-card max-h-[80vh] w-full max-w-[520px] overflow-y-auto p-5" onClick={(e) => e.stopPropagation()}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-extrabold">
                  {modal === "rules" ? "📜 قوانین بازی" : modal === "guide" ? "📖 راهنمای بازی" : "🛟 پشتیبانی"}
                </h3>
                <button onClick={() => setModal(null)} className="cl-btn-ghost px-3 py-1 text-sm">✕</button>
              </div>
              {modal === "rules" && (
                <ul className="space-y-2 text-xs leading-6 text-slate-300">
                  <li>⚽ هر فرد فقط یک حساب و یک باشگاه دارد.</li>
                  <li>🏟️ هر باشگاه فقط یک مدیر دارد؛ باشگاهِ گرفته‌شده قابل انتخاب نیست.</li>
                  <li>🔄 هیچ انتقالی بدون تأیید مالک باشگاه انجام نمی‌شود.</li>
                  <li>💰 تمام پول‌ها در سرور کنترل می‌شود؛ دستکاری = مسدودی.</li>
                  <li>🗓️ هر فصل ۳۰ روز است و افتخارات پاک نمی‌شوند.</li>
                  <li>🌟 بازیکنان آکادمی خیالی‌اند و به‌عنوان واقعی معرفی نمی‌شوند.</li>
                  <li>👑 خرید VIP هیچ تضمینی برای برد نمی‌دهد؛ فقط امکانات رفاهی.</li>
                </ul>
              )}
              {modal === "guide" && (
                <ul className="space-y-2 text-xs leading-6 text-slate-300">
                  <li>۱️⃣ یک باشگاه از میان ۴۸۸ باشگاه ۳۰ لیگ جهان انتخاب کن.</li>
                  <li>۲️⃣ در صفحه «تیم» ترکیب ۱۱ نفره و تاکتیک را بچین (یا خودکار).</li>
                  <li>۳️⃣ در «مسابقات» بازی بعدی را انجام بده و گزارش را ببین.</li>
                  <li>۴️⃣ با «بازار» تیم را تقویت کن؛ پیشنهاد بده یا بازیکن آزاد جذب کن.</li>
                  <li>۵️⃣ تمرین، آکادمی، ورزشگاه و کادر فنی را فراموش نکن.</li>
                  <li>۶️⃣ جایزه روزانه بگیر و مأموریت‌ها را کامل کن.</li>
                </ul>
              )}
              {modal === "support" && (
                <div className="space-y-2 text-xs leading-6 text-slate-300">
                  <p>برای پشتیبانی، inside بازی از بخش «بیشتر» → پیام به مدیران استفاده کن یا به آیدی پشتیبانی در تلگرام پیام بده.</p>
                  <p className="cl-inset p-2 text-center font-bold text-emerald-300" dir="ltr">@CareerLeague1_Support</p>
                  <p>اعلان‌های مهم (مسابقه، پیشنهاد خرید، مصدومیت) داخل بازی و ربات ارسال می‌شود.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

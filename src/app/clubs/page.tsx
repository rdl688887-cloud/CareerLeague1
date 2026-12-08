"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ClubBadge, Loading, EmptyState, useTelegram } from "@/components/ui";
import { api } from "@/lib/api-client";
import { fmtMoney, fmtNum } from "@/lib/game-utils";

type Club = {
  id: number; name: string; faName: string; shortName: string;
  country: string; faCountry: string; league: string; faLeague: string;
  city: string; stadium: string; capacity: number;
  color1: string; color2: string; balance: number; fans: number;
  reputation: number; power: number; marketValue: number;
  ownerId: number | null; ownerName: string | null;
};

export default function ClubsPage() {
  useTelegram();
  const router = useRouter();
  const [clubs, setClubs] = useState<Club[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [leagues, setLeagues] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("");
  const [league, setLeague] = useState("");
  const [onlyFree, setOnlyFree] = useState(true);
  const [loading, setLoading] = useState(true);
  const [picking, setPicking] = useState<number | null>(null);
  const [confirm, setConfirm] = useState<Club | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (country) params.set("country", country);
      if (league) params.set("league", league);
      if (onlyFree) params.set("available", "1");
      const res = await api<{ clubs: Club[]; countries: string[]; leagues: string[] }>(`/api/clubs?${params}`);
      setClubs(res.clubs);
      setCountries(res.countries);
      setLeagues(res.leagues);
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // if already has club -> game
    api<{ user: { clubId: number | null } }>("/api/me")
      .then((me) => {
        if (me.user.clubId) router.push("/game");
      })
      .catch(() => router.push("/"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, country, league, onlyFree]);

  const pick = async (c: Club) => {
    setPicking(c.id);
    try {
      await api("/api/clubs", { method: "POST", body: JSON.stringify({ clubId: c.id }) });
      router.push("/game");
    } catch (e) {
      alert((e as Error).message);
      setPicking(null);
      setConfirm(null);
      load();
    }
  };

  return (
    <div className="cl-app min-h-screen">
      <div className="mx-auto max-w-[520px] space-y-3 p-4">
        <div className="pt-2 text-center">
          <h1 className="text-xl font-black">🏟️ انتخاب باشگاه</h1>
          <p className="mt-1 text-[11px] text-slate-400">یک باشگاه از ۴۸۸ باشگاه ۳۰ لیگ جهان انتخاب کن — هر باشگاه فقط یک مدیر دارد</p>
        </div>

        <div className="cl-card space-y-2 p-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 جستجوی باشگاه، شهر..."
            className="cl-input w-full px-3 py-2.5 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <select value={country} onChange={(e) => setCountry(e.target.value)} className="cl-input px-2 py-2 text-xs">
              <option value="">🌍 همه کشورها</option>
              {countries.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={league} onChange={(e) => setLeague(e.target.value)} className="cl-input px-2 py-2 text-xs">
              <option value="">🏆 همه لیگ‌ها</option>
              {leagues.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input type="checkbox" checked={onlyFree} onChange={(e) => setOnlyFree(e.target.checked)} className="h-4 w-4 accent-emerald-500" />
            فقط باشگاه‌های بدون مدیر
          </label>
        </div>

        {loading ? <Loading text="در حال بارگذاری باشگاه‌ها..." /> : clubs.length === 0 ? (
          <EmptyState icon="🏟️" text="باشگاهی پیدا نشد" />
        ) : (
          <div className="space-y-2">
            {clubs.map((c) => (
              <div key={c.id} className="cl-card anim-fadeUp p-3">
                <div className="flex items-center gap-3">
                  <ClubBadge short={c.shortName} color1={c.color1} color2={c.color2} size={52} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-sm font-extrabold">{c.faName}</h3>
                      {c.ownerId ? (
                        <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[9px] font-bold text-red-300">🔒 {c.ownerName}</span>
                      ) : (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold text-emerald-300">آزاد ✅</span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-400" dir="ltr" style={{ textAlign: "right" }}>{c.name}</div>
                    <div className="mt-0.5 text-[10px] text-slate-500">📍 {c.city} • {c.faCountry} • {c.faLeague}</div>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-1.5 text-center">
                  <div className="cl-inset px-1 py-1.5"><div className="text-[9px] text-slate-500">قدرت</div><div className="text-xs font-black text-amber-300">⭐ {c.power}</div></div>
                  <div className="cl-inset px-1 py-1.5"><div className="text-[9px] text-slate-500">ارزش</div><div className="text-xs font-black text-emerald-300" dir="ltr">{fmtMoney(c.marketValue)}</div></div>
                  <div className="cl-inset px-1 py-1.5"><div className="text-[9px] text-slate-500">هوادار</div><div className="text-xs font-black" dir="ltr">👥 {fmtNum(c.fans)}</div></div>
                  <div className="cl-inset px-1 py-1.5"><div className="text-[9px] text-slate-500">ورزشگاه</div><div className="text-xs font-black" dir="ltr">{fmtNum(c.capacity)}</div></div>
                </div>
                {!c.ownerId && (
                  <button onClick={() => setConfirm(c)} disabled={picking === c.id} className="cl-btn mt-2 w-full py-2.5 text-sm">
                    {picking === c.id ? "⏳ ..." : `مدیریت ${c.faName} را می‌خواهم ✍️`}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {confirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setConfirm(null)}>
            <div className="cl-card w-full max-w-[400px] p-5 text-center" onClick={(e) => e.stopPropagation()}>
              <ClubBadge short={confirm.shortName} color1={confirm.color1} color2={confirm.color2} size={64} />
              <h3 className="mx-auto mt-2 flex items-center justify-center gap-2 text-base font-black">{confirm.faName}</h3>
              <p className="mt-2 text-xs leading-6 text-slate-400">
                مطمئنی؟ با تأیید، مدیریت <b className="text-white">{confirm.faName}</b> برای همیشه به تو سپرده می‌شود و پاداش خوش‌آمد ۵ میلیون یورو می‌گیری. 🎁
                <br />نام و لوگوی باشگاه واقعی باقی می‌ماند و قابل تغییر نیست.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button onClick={() => setConfirm(null)} className="cl-btn-ghost py-2.5 text-sm">انصراف</button>
                <button onClick={() => pick(confirm)} className="cl-btn py-2.5 text-sm">تأیید ✅</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

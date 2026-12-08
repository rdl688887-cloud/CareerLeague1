"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SectionTitle, Loading, EmptyState, PlayerRow, Modal, TierBadge, type PlayerLite } from "@/components/ui";
import { api, haptic } from "@/lib/api-client";
import { fmtMoney } from "@/lib/game-utils";

type Listing = {
  listing: { id: number; playerId: number; fromClubId: number; type: string; askingPrice: number };
  player: PlayerLite & { wage: number };
  seller: { id: number; faName: string; ownerId: number | null };
};
type Offer = {
  id: number; playerId: number; fromClubId: number; toClubId: number | null;
  amount: number; status: string; message: string; isLoan: boolean;
  player: PlayerLite; fromClub: { faName: string }; toClub: { faName: string } | null;
};

type MarketData = {
  market: Listing[];
  freeAgents: (PlayerLite & { wage: number })[];
  sent: Offer[];
  received: Offer[];
  myListings: { listing: Listing["listing"]; player: PlayerLite }[];
  history: { id: number; playerName: string; fromClubName: string; toClubName: string; amount: number; type: string }[];
};

const TABS = [
  { id: "market", label: "🔄 بازار" },
  { id: "search", label: "🔍 جستجو" },
  { id: "offers", label: "📩 پیشنهادها" },
  { id: "free", label: "🆓 آزادها" },
  { id: "mine", label: "📦 فروش‌های من" },
  { id: "history", label: "🗞️ سوابق" },
];

export default function MarketPage() {
  const router = useRouter();
  const [tab, setTab] = useState("market");
  const [data, setData] = useState<MarketData | null>(null);
  const [search, setSearch] = useState("");
  const [pos, setPos] = useState("");
  const [offerFor, setOfferFor] = useState<{ player: PlayerLite; asking: number; seller: string } | null>(null);
  const [offerAmount, setOfferAmount] = useState("");
  const [offerMsg, setOfferMsg] = useState("");
  const [offerLoan, setOfferLoan] = useState(false);
  const [offerSwap, setOfferSwap] = useState("");
  const [mySquad, setMySquad] = useState<PlayerLite[]>([]);
  const [sellFor, setSellFor] = useState<PlayerLite | null>(null);
  const [sellPrice, setSellPrice] = useState("");
  const [busy, setBusy] = useState(false);
  // player search
  const [ps, setPs] = useState("");
  const [psPos, setPsPos] = useState("");
  const [psMin, setPsMin] = useState(70);
  const [realOnly, setRealOnly] = useState(true);
  const [psResults, setPsResults] = useState<(PlayerLite & { clubName: string; clubId: number | null })[]>([]);

  const load = async () => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (pos) params.set("pos", pos);
    const d = await api<MarketData>(`/api/transfers?${params}`);
    setData(d);
  };

  useEffect(() => {
    load().catch((e) => alert((e as Error).message));
    api<{ squad: PlayerLite[] }>("/api/team").then((t) => setMySquad(t.squad)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { if (tab === "market") load().catch(() => {}); }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, pos]);

  const searchPlayers = async () => {
    const params = new URLSearchParams({ min: String(psMin), limit: "30", real: realOnly ? "1" : "0" });
    if (ps) params.set("search", ps);
    if (psPos) params.set("pos", psPos);
    const r = await api<{ players: typeof psResults }>(`/api/players?${params}`);
    setPsResults(r.players);
  };

  const sendOffer = async () => {
    if (!offerFor) return;
    const amtM = parseFloat(offerAmount);
    if (!amtM || amtM <= 0) { alert("مبلغ را به میلیون یورو وارد کن"); return; }
    setBusy(true);
    try {
      const r = await api<{ autoAccepted?: boolean }>("/api/transfers", {
        method: "POST",
        body: JSON.stringify({
          action: "offer", playerId: offerFor.player.id,
          amount: Math.round(amtM * 1e6), message: offerMsg, isLoan: offerLoan,
          swapPlayerId: offerSwap ? Number(offerSwap) : undefined,
        }),
      });
      haptic("success");
      alert(r.autoAccepted ? "✅ خرید فوری انجام شد! بازیکن به تیم تو پیوست." : "📩 پیشنهاد ارسال شد! منتظر جواب مالک باش.");
      setOfferFor(null);
      setOfferAmount(""); setOfferMsg(""); setOfferLoan(false); setOfferSwap("");
      await load();
    } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
  };

  const listPlayer = async () => {
    if (!sellFor) return;
    const p = parseFloat(sellPrice);
    if (!p || p <= 0) { alert("قیمت به میلیون یورو؟"); return; }
    try {
      await api("/api/transfers", { method: "POST", body: JSON.stringify({ action: "list", playerId: sellFor.id, price: Math.round(p * 1e6) }) });
      setSellFor(null); setSellPrice("");
      await load();
    } catch (e) { alert((e as Error).message); }
  };

  const act = async (action: string, payload: object, confirmMsg?: string) => {
    if (confirmMsg && !confirm(confirmMsg)) return;
    try {
      await api("/api/transfers", { method: "POST", body: JSON.stringify({ action, ...payload }) });
      haptic("success");
      await load();
    } catch (e) { alert((e as Error).message); }
  };

  if (!data) return <Loading text="در حال بارگذاری بازار..." />;

  return (
    <div className="space-y-3">
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`cl-tab px-3 py-2 text-[11px] ${tab === t.id ? "active" : ""}`}>
            {t.label}
            {t.id === "offers" && data.received.filter((o) => o.status === "pending").length > 0 && (
              <span className="mr-1 rounded-full bg-red-500 px-1.5 text-[9px] text-white">{data.received.filter((o) => o.status === "pending").length}</span>
            )}
          </button>
        ))}
      </div>

      {tab === "market" && (
        <div className="space-y-2">
          <div className="cl-card flex gap-2 p-2">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 نام بازیکن..." className="cl-input flex-1 px-3 py-2 text-xs" />
            <select value={pos} onChange={(e) => setPos(e.target.value)} className="cl-input px-2 py-2 text-xs">
              <option value="">همه پست‌ها</option>
              {["GK", "CB", "RB", "LB", "CDM", "CM", "CAM", "RW", "LW", "ST"].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          {data.market.length === 0 && <EmptyState icon="🏪" text="بازار خالی است — بازیکنانت را برای فروش بگذار!" />}
          {data.market.map(({ listing, player, seller }) => (
            <div key={listing.id}>
              <PlayerRow p={{ ...player, clubName: seller.faName }} onClick={() => router.push(`/game/player/${player.id}`)} />
              <div className="cl-inset -mt-1 flex items-center justify-between p-2">
                <span className="text-[11px] font-bold text-amber-300">💰 {fmtMoney(listing.askingPrice)} {listing.type === "loan" ? "(قرضی)" : ""}</span>
                <button
                  onClick={() => { setOfferFor({ player, asking: listing.askingPrice, seller: seller.faName }); setOfferAmount((listing.askingPrice / 1e6).toFixed(1)); }}
                  className="cl-btn px-4 py-1.5 text-xs"
                >
                  📩 پیشنهاد خرید
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "search" && (
        <div className="space-y-2">
          <div className="cl-card space-y-2 p-3">
            <input value={ps} onChange={(e) => setPs(e.target.value)} placeholder="🔍 نام بازیکن واقعی..." className="cl-input w-full px-3 py-2 text-xs" />
            <div className="flex gap-2">
              <select value={psPos} onChange={(e) => setPsPos(e.target.value)} className="cl-input flex-1 px-2 py-2 text-xs">
                <option value="">همه پست‌ها</option>
                {["GK", "CB", "RB", "LB", "CDM", "CM", "CAM", "RW", "LW", "ST", "CF"].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <select value={psMin} onChange={(e) => setPsMin(Number(e.target.value))} className="cl-input flex-1 px-2 py-2 text-xs">
                <option value={0}>اورال: همه</option>
                <option value={80}>اورال +80</option>
                <option value={85}>اورال +85</option>
                <option value={88}>اورال +88</option>
                <option value={90}>اورال +90 🌟</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-[11px] text-slate-300">
              <input type="checkbox" checked={realOnly} onChange={(e) => setRealOnly(e.target.checked)} className="h-4 w-4 accent-emerald-500" />
              فقط بازیکنان واقعی (بدون ⏳ موقت)
            </label>
            <button onClick={searchPlayers} className="cl-btn w-full py-2 text-xs">جستجو 🔍</button>
          </div>
          <p className="text-[10px] text-slate-500">💡 به هر بازیکنی (حتی غیر لیست‌شده) می‌توانی پیشنهاد بدهی. مالک باید تأیید کند. بازیکنان ⏳ موقت‌اند و دیتای واقعی‌شان به‌زودی ثبت می‌شود.</p>
          {psResults.map((p) => (
            <div key={p.id}>
              <PlayerRow p={p} onClick={() => router.push(`/game/player/${p.id}`)} />
              {p.clubId ? (
                <div className="cl-inset -mt-1 flex items-center justify-between p-2">
                  <span className="text-[10px] text-slate-400">{p.clubName} • ارزش {fmtMoney(p.marketValue)}</span>
                  <button onClick={() => { setOfferFor({ player: p, asking: p.marketValue, seller: p.clubName ?? "" }); setOfferAmount((p.marketValue / 1e6).toFixed(1)); }} className="cl-btn px-3 py-1.5 text-[11px]">📩 پیشنهاد</button>
                </div>
              ) : (
                <div className="cl-inset -mt-1 p-2 text-center text-[11px] text-emerald-300">بازیکن آزاد — از تب آزادها جذب کن 🆓</div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "offers" && (
        <div className="space-y-2">
          <SectionTitle icon="📥" title="دریافتی (برای بازیکنان تو)" />
          {data.received.filter((o) => o.status === "pending").length === 0 && <EmptyState text="پیشنهاد فعالی نداری" />}
          {data.received.filter((o) => o.status === "pending").map((o) => (
            <div key={o.id} className="cl-card border-amber-400/20 p-3">
              <div className="flex items-center justify-between">
                <b className="text-xs" dir="ltr">{o.player?.name}</b>
                <TierBadge overall={o.player?.overall ?? 70} />
              </div>
              <div className="mt-1 text-[11px] text-slate-300">🏟️ {o.fromClub?.faName} — 💰 <b className="text-emerald-300">{fmtMoney(o.amount)}</b> {o.isLoan ? "(قرضی)" : ""}</div>
              {o.message && <div className="cl-inset mt-1 p-1.5 text-[10px] text-slate-400">«{o.message}»</div>}
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button onClick={() => act("accept-offer", { offerId: o.id }, `فروش به ${fmtMoney(o.amount)}؟`)} className="cl-btn py-2 text-xs">✅ قبول</button>
                <button onClick={() => act("reject-offer", { offerId: o.id })} className="cl-btn-danger py-2 text-xs">❌ رد</button>
              </div>
            </div>
          ))}
          <SectionTitle icon="📤" title="ارسالی (پیشنهادهای تو)" />
          {data.sent.length === 0 && <EmptyState text="پیشنهادی نفرستاده‌ای" />}
          {data.sent.map((o) => (
            <div key={o.id} className="cl-inset flex items-center justify-between p-2.5 text-[11px]">
              <div>
                <b dir="ltr">{o.player?.name}</b> → {o.toClub?.faName}
                <div className="text-slate-400">{fmtMoney(o.amount)} • {o.status === "pending" ? "⏳ در انتظار" : o.status === "accepted" ? "✅ قبول شد" : o.status === "rejected" ? "❌ رد شد" : o.status}</div>
              </div>
              {o.status === "pending" && <button onClick={() => act("cancel-offer", { offerId: o.id })} className="cl-btn-ghost px-2 py-1 text-[10px]">لغو</button>}
            </div>
          ))}
        </div>
      )}

      {tab === "free" && (
        <div className="space-y-2">
          <SectionTitle icon="🆓" title="بازیکنان آزاد (بدون تیم)" />
          <p className="text-[10px] text-slate-500">💡 فقط پاداش امضا (۱۲٪ ارزش) می‌پردازی — بدون نیاز به تأیید!</p>
          {data.freeAgents.length === 0 && <EmptyState text="بازیکن آزادی نیست" />}
          {data.freeAgents.map((p) => (
            <div key={p.id}>
              <PlayerRow p={{ ...p, clubName: "آزاد" }} onClick={() => router.push(`/game/player/${p.id}`)} />
              <div className="cl-inset -mt-1 flex items-center justify-between p-2">
                <span className="text-[11px] text-slate-300">✍️ پاداش امضا: <b className="text-amber-300">{fmtMoney(Math.round(p.marketValue * 0.12))}</b></span>
                <button onClick={() => act("buy-free", { playerId: p.id }, `جذب ${p.name}؟`)} className="cl-btn px-4 py-1.5 text-xs">جذب ✍️</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "mine" && (
        <div className="space-y-2">
          <SectionTitle icon="📦" title="در حال فروش" />
          {data.myListings.length === 0 && <EmptyState icon="📦" text="چیزی برای فروش نگذاشته‌ای" />}
          {data.myListings.map(({ listing, player }) => (
            <div key={listing.id} className="cl-inset flex items-center justify-between p-2.5 text-xs">
              <b dir="ltr">{player?.name}</b>
              <span className="text-amber-300">{fmtMoney(listing.askingPrice)}</span>
              <button onClick={() => act("unlist", { transferId: listing.id })} className="cl-btn-ghost px-2 py-1 text-[10px]">برداشتن</button>
            </div>
          ))}
          <SectionTitle icon="🏷️" title="فروش بازیکن جدید" />
          <div className="max-h-96 space-y-1 overflow-y-auto">
            {mySquad.filter((p) => !data.myListings.some((l) => l.listing.playerId === p.id)).map((p) => (
              <div key={p.id} className="cl-inset flex items-center justify-between p-2 text-xs">
                <span><b dir="ltr">{p.name}</b> <span className="text-slate-500">• ⭐{p.overall} • {fmtMoney(p.marketValue)}</span></span>
                <button onClick={() => { setSellFor(p); setSellPrice((p.marketValue / 1e6).toFixed(1)); }} className="cl-btn px-3 py-1 text-[11px]">فروش 🏷️</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "history" && (
        <div className="space-y-1">
          <SectionTitle icon="🗞️" title="آخرین نقل‌وانتقالات جهان" />
          {data.history.map((h) => (
            <div key={h.id} className="cl-inset p-2.5 text-[11px]">
              <b dir="ltr">{h.playerName}</b>
              <div className="text-slate-400">{h.fromClubName} ← {h.toClubName} • <b className="text-emerald-300">{fmtMoney(h.amount)}</b> {h.type === "loan" ? "(قرضی)" : h.type === "swap" ? "(معاوضه)" : ""}</div>
            </div>
          ))}
        </div>
      )}

      {/* offer modal */}
      {offerFor && (
        <Modal title={`پیشنهاد برای ${offerFor.player.name}`} onClose={() => setOfferFor(null)}>
          <div className="space-y-2">
            <p className="text-[11px] text-slate-400">فروشنده: {offerFor.seller} • ارزش بازار: {fmtMoney(offerFor.player.marketValue)} • قیمت درخواستی: {fmtMoney(offerFor.asking)}</p>
            <label className="block text-[11px]">مبلغ پیشنهادی (میلیون یورو)</label>
            <input value={offerAmount} onChange={(e) => setOfferAmount(e.target.value)} type="number" step="0.1" className="cl-input w-full px-3 py-2 text-sm" dir="ltr" />
            <label className="block text-[11px]">پیام (اختیاری)</label>
            <input value={offerMsg} onChange={(e) => setOfferMsg(e.target.value)} placeholder="مثلاً: ستاره‌ام را می‌خواهم!" className="cl-input w-full px-3 py-2 text-xs" />
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={offerLoan} onChange={(e) => setOfferLoan(e.target.checked)} className="h-4 w-4 accent-emerald-500" />
              پیشنهاد قرضی (یک فصل، آخر فصل برمی‌گردد)
            </label>
            <label className="block text-[11px]">معاوضه با بازیکن من (اختیاری)</label>
            <select value={offerSwap} onChange={(e) => setOfferSwap(e.target.value)} className="cl-input w-full px-2 py-2 text-xs">
              <option value="">بدون معاوضه (فقط نقد)</option>
              {mySquad.map((p) => <option key={p.id} value={p.id}>{p.name} (⭐{p.overall})</option>)}
            </select>
            <button onClick={sendOffer} disabled={busy} className="cl-btn w-full py-2.5 text-sm">📩 ارسال پیشنهاد</button>
          </div>
        </Modal>
      )}

      {/* sell modal */}
      {sellFor && (
        <Modal title={`فروش ${sellFor.name}`} onClose={() => setSellFor(null)}>
          <div className="space-y-2">
            <p className="text-[11px] text-slate-400">ارزش بازار: {fmtMoney(sellFor.marketValue)}</p>
            <label className="block text-[11px]">قیمت درخواستی (میلیون یورو)</label>
            <input value={sellPrice} onChange={(e) => setSellPrice(e.target.value)} type="number" step="0.1" className="cl-input w-full px-3 py-2 text-sm" dir="ltr" />
            <button onClick={listPlayer} className="cl-btn w-full py-2.5 text-sm">ثبت در بازار 🏷️</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

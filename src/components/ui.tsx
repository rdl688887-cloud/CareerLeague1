"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { overallTier, positionFa, fmtMoney, fmtNum } from "@/lib/game-utils";

// ---------- Telegram ----------
export function useTelegram() {
  useEffect(() => {
    try {
      const w = window as unknown as { Telegram?: { WebApp?: { ready?: () => void; expand?: () => void; setHeaderColor?: (c: string) => void; setBackgroundColor?: (c: string) => void } } };
      w.Telegram?.WebApp?.ready?.();
      w.Telegram?.WebApp?.expand?.();
      w.Telegram?.WebApp?.setHeaderColor?.("#04120c");
      w.Telegram?.WebApp?.setBackgroundColor?.("#04120c");
    } catch { /* noop */ }
  }, []);
}

// ---------- Badges & Avatars ----------
export function ClubBadge({ short, color1, color2, size = 44 }: { short: string; color1: string; color2: string; size?: number }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full font-black text-white"
      style={{
        width: size, height: size, fontSize: size * 0.28,
        background: `linear-gradient(135deg, ${color1}, ${color2})`,
        boxShadow: `0 4px 14px ${color1}55, inset 0 2px 4px rgba(255,255,255,.3)`,
        border: "2px solid rgba(255,255,255,.25)",
      }}
    >
      {short}
    </div>
  );
}

export function PlayerAvatar({ name, hue, size = 44, overall }: { name: string; hue: number; size?: number; overall?: number }) {
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div
        className="flex h-full w-full items-center justify-center rounded-full font-black text-white"
        style={{
          fontSize: size * 0.32,
          background: `linear-gradient(135deg, hsl(${hue},60%,45%), hsl(${(hue + 40) % 360},65%,25%))`,
          border: "2px solid rgba(255,255,255,.2)",
        }}
      >
        {initials}
      </div>
      {overall != null && (
        <div
          className="absolute -bottom-1 -left-1 rounded-md px-1 font-black"
          style={{ fontSize: 10, background: "#f5c518", color: "#231a02", border: "1px solid #fff3" }}
        >
          {overall}
        </div>
      )}
    </div>
  );
}

export function TierBadge({ overall }: { overall: number }) {
  const t = overallTier(overall);
  return (
    <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ color: t.color, background: t.bg, border: `1px solid ${t.color}44` }}>
      {overall} • {t.fa}
    </span>
  );
}

// ---------- Layout pieces ----------
export function SectionTitle({ icon, title, action }: { icon: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-100">
        <span>{icon}</span> {title}
      </h2>
      {action}
    </div>
  );
}

export function Stat({ label, value, sub, icon }: { label: string; value: string; sub?: string; icon?: string }) {
  return (
    <div className="cl-inset flex-1 px-2 py-2 text-center">
      <div className="text-[10px] text-slate-400">{icon ? `${icon} ` : ""}{label}</div>
      <div className="mt-0.5 text-sm font-black text-white" dir="ltr">{value}</div>
      {sub && <div className="text-[10px] text-slate-500">{sub}</div>}
    </div>
  );
}

export function Loading({ text = "در حال بارگذاری..." }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16">
      <div className="text-4xl">⚽</div>
      <div className="h-1.5 w-32 overflow-hidden rounded-full bg-white/10">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-emerald-400" />
      </div>
      <div className="text-xs text-slate-400">{text}</div>
    </div>
  );
}

export function EmptyState({ icon = "📭", text }: { icon?: string; text: string }) {
  return (
    <div className="cl-inset flex flex-col items-center gap-2 py-8 text-center">
      <div className="text-3xl">{icon}</div>
      <div className="text-xs text-slate-400">{text}</div>
    </div>
  );
}

export function ProgressBar({ value, max = 100, color = "#10b981" }: { value: number; max?: number; color?: string }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10" dir="ltr">
      <div className="h-full rounded-full" style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: color }} />
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="cl-card max-h-[88vh] w-full max-w-[480px] overflow-y-auto p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-extrabold">{title}</h3>
          <button onClick={onClose} className="cl-btn-ghost px-3 py-1 text-sm">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ---------- Top bar / Bottom nav ----------
export function TopBar({ user, club, unread, onBell }: {
  user: { firstName: string; coins: number; vipUntil?: string | null } | null;
  club: { faName: string; shortName: string; color1: string; color2: string; balance: number } | null;
  unread: number;
  onBell: () => void;
}) {
  const vip = user?.vipUntil ? new Date(user.vipUntil) > new Date() : false;
  return (
    <div className="sticky top-0 z-40 border-b border-white/10 bg-[#04120c]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[520px] items-center gap-2 px-3 py-2">
        {club && <ClubBadge short={club.shortName} color1={club.color1} color2={club.color2} size={38} />}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 truncate text-[13px] font-extrabold">
            {club?.faName ?? "CareerLeague1"}
            {vip && <span className="rounded bg-amber-400/20 px-1 text-[9px] text-amber-300">VIP👑</span>}
          </div>
          <div className="truncate text-[11px] text-emerald-300" dir="ltr">{club ? fmtMoney(club.balance) : user?.firstName ?? ""}</div>
        </div>
        <div className="cl-inset flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-amber-300">
          🪙 {fmtNum(user?.coins ?? 0)}
        </div>
        <button onClick={onBell} className="cl-btn-ghost relative px-2.5 py-1.5 text-base">
          🔔
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-black text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}

const NAV = [
  { href: "/game", icon: "🏠", label: "خانه" },
  { href: "/game/team", icon: "👥", label: "تیم" },
  { href: "/game/matches", icon: "⚽", label: "مسابقات" },
  { href: "/game/market", icon: "🔄", label: "بازار" },
  { href: "/game/club", icon: "🏟️", label: "باشگاه" },
  { href: "/game/more", icon: "☰", label: "بیشتر" },
];

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#04120c]/95 backdrop-blur-md" style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
      <div className="mx-auto grid max-w-[520px] grid-cols-6 px-1 py-1.5">
        {NAV.map((n) => {
          const active = pathname === n.href || (n.href !== "/game" && pathname.startsWith(n.href));
          return (
            <button
              key={n.href}
              onClick={() => router.push(n.href)}
              className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${active ? "text-emerald-300" : "text-slate-500"}`}
              style={active ? { background: "rgba(16,185,129,.12)" } : undefined}
            >
              <span className="text-lg leading-none">{n.icon}</span>
              {n.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------- Match card ----------
export type MatchFull = {
  id: number; homeScore: number | null; awayScore: number | null; status: string;
  competitionFa: string; roundName: string; round: number;
  home: { id: number; faName: string; shortName: string; color1: string; color2: string } | null;
  away: { id: number; faName: string; shortName: string; color1: string; color2: string } | null;
  report?: unknown;
};

export function MatchCard({ m, onClick, action }: { m: MatchFull; onClick?: () => void; action?: React.ReactNode }) {
  const played = m.status === "played";
  return (
    <div className="cl-card cursor-pointer p-3" onClick={onClick}>
      <div className="mb-2 flex items-center justify-between text-[10px] text-slate-400">
        <span>{m.competitionFa} • {m.roundName}</span>
        <span className={`rounded-full px-2 py-0.5 font-bold ${played ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}`}>
          {played ? "پایان" : "پیش‌رو"}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-1 items-center gap-2">
          {m.home && <ClubBadge short={m.home.shortName} color1={m.home.color1} color2={m.home.color2} size={34} />}
          <span className="truncate text-xs font-bold">{m.home?.faName}</span>
        </div>
        <div className="cl-inset px-3 py-1 text-base font-black" dir="ltr">
          {played ? `${m.homeScore} - ${m.awayScore}` : "VS"}
        </div>
        <div className="flex flex-1 items-center justify-end gap-2">
          <span className="truncate text-xs font-bold">{m.away?.faName}</span>
          {m.away && <ClubBadge short={m.away.shortName} color1={m.away.color1} color2={m.away.color2} size={34} />}
        </div>
      </div>
      {action && <div className="mt-2" onClick={(e) => e.stopPropagation()}>{action}</div>}
    </div>
  );
}

// ---------- Player row ----------
export type PlayerLite = {
  id: number; name: string; position: string; positionGroup: string; overall: number;
  age: number; marketValue: number; fitness: number; injuryDays: number; suspension: number;
  photoHue: number; goals?: number; assists?: number; clubName?: string; wage?: number;
  isPlaceholder?: boolean; isYouth?: boolean;
};

export function PlayerRow({ p, onClick, right }: { p: PlayerLite; onClick?: () => void; right?: React.ReactNode }) {
  return (
    <div className="cl-card flex cursor-pointer items-center gap-2.5 p-2.5" onClick={onClick}>
      <PlayerAvatar name={p.name} hue={p.photoHue} size={42} overall={p.overall} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[13px] font-extrabold" dir="ltr">{p.name}</span>
          {p.injuryDays > 0 && <span title="مصدوم">🚑</span>}
          {p.suspension > 0 && <span title="محروم">🟥</span>}
          {p.isPlaceholder ? <span title="بازیکن موقت — دیتای واقعی به‌زودی">⏳</span> : p.isYouth ? <span title="آکادمی (خیالی)">🌟</span> : null}
        </div>
        <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-400">
          <span className="rounded bg-white/10 px-1.5 py-0.5 font-bold text-slate-200">{p.position}</span>
          <span>{positionFa(p.position)}</span>
          <span>• {p.age} ساله</span>
          {p.clubName && <span>• {p.clubName}</span>}
        </div>
        <div className="mt-1 flex items-center gap-2">
          <div className="flex-1"><ProgressBar value={p.fitness} color={p.fitness > 70 ? "#10b981" : p.fitness > 40 ? "#f59e0b" : "#ef4444"} /></div>
          <span className="text-[9px] text-slate-500">{p.fitness}٪</span>
        </div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <TierBadge overall={p.overall} />
        <span className="text-[10px] font-bold text-emerald-300" dir="ltr">{fmtMoney(p.marketValue)}</span>
        {right}
      </div>
    </div>
  );
}

// ---------- Pitch ----------
export type SlotInfo = { slot: number; playerId: number; pos: string; x: number; y: number };

export function Pitch({ slots, players, selectedSlot, onSlotClick, height = 420 }: {
  slots: { pos: string; x: number; y: number }[];
  players: Map<number, { name: string; overall: number; hue: number; injured?: boolean }>;
  selectedSlot?: number | null;
  onSlotClick?: (slotIdx: number) => void;
  height?: number;
}) {
  // map starters by slot
  return (
    <div className="pitch-bg relative w-full overflow-hidden rounded-2xl" style={{ height }} dir="ltr">
      {/* lines */}
      <div className="pitch-line absolute left-1/2 top-0 h-[16%] w-[56%] -translate-x-1/2 rounded-b-xl border-t-0" />
      <div className="pitch-line absolute bottom-0 left-1/2 h-[16%] w-[56%] -translate-x-1/2 rounded-t-xl border-b-0" />
      <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-white/25" />
      <div className="pitch-line absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full" />
      {slots.map((s, idx) => {
        const info = (s as unknown as SlotInfo).playerId != null ? players.get((s as unknown as SlotInfo).playerId) : undefined;
        const sel = selectedSlot === idx;
        return (
          <button
            key={idx}
            onClick={() => onSlotClick?.(idx)}
            className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5"
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
          >
            <div
              className="flex h-10 w-10 items-center justify-center rounded-full text-[11px] font-black text-white"
              style={{
                background: info ? `linear-gradient(135deg, hsl(${info.hue},60%,45%), hsl(${(info.hue + 40) % 360},65%,25%))` : "rgba(0,0,0,.5)",
                border: sel ? "3px solid #f5c518" : "2px solid rgba(255,255,255,.5)",
                boxShadow: sel ? "0 0 16px rgba(245,197,24,.8)" : "0 2px 8px rgba(0,0,0,.5)",
                opacity: info?.injured ? 0.5 : 1,
              }}
            >
              {info ? info.overall : s.pos}
            </div>
            <div
              className="max-w-[76px] truncate rounded px-1 text-[8px] font-bold"
              style={{ background: "rgba(0,0,0,.65)", color: info ? "#fff" : "#f5c518" }}
            >
              {info ? info.name.split(" ").slice(-1)[0] : `+ ${s.pos}`}
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function FormationPitch({ starters, allSlots, players, selectedSlot, onSlotClick }: {
  starters: SlotInfo[];
  allSlots: { pos: string; x: number; y: number }[];
  players: Map<number, { name: string; overall: number; hue: number; injured?: boolean }>;
  selectedSlot?: number | null;
  onSlotClick?: (slotIdx: number) => void;
}) {
  const merged = allSlots.map((s, idx) => {
    const st = starters.find((x) => x.slot === idx);
    return st ? { ...s, playerId: st.playerId } : { ...s, playerId: undefined as unknown as number };
  });
  return <Pitch slots={merged} players={players} selectedSlot={selectedSlot} onSlotClick={onSlotClick} />;
}

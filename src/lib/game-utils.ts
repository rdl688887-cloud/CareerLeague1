// Shared game constants & helpers (usable on server and client)
export const FORMATIONS: Record<string, { name: string; fa: string; style: string; lines: string[][] }> = {
  "4-3-3": {
    name: "4-3-3",
    fa: "۴-۳-۳",
    style: "هجومی",
    lines: [["GK"], ["RB", "CB", "CB", "LB"], ["CM", "CM", "CM"], ["RW", "ST", "LW"]],
  },
  "4-4-2": {
    name: "4-4-2",
    fa: "۴-۴-۲",
    style: "متعادل",
    lines: [["GK"], ["RB", "CB", "CB", "LB"], ["RM", "CM", "CM", "LM"], ["ST", "ST"]],
  },
  "4-2-3-1": {
    name: "4-2-3-1",
    fa: "۴-۲-۳-۱",
    style: "کنترل میانه میدان",
    lines: [["GK"], ["RB", "CB", "CB", "LB"], ["CDM", "CDM"], ["RW", "CAM", "LW"], ["ST"]],
  },
  "3-5-2": {
    name: "3-5-2",
    fa: "۳-۵-۲",
    style: "میانه میدان قوی",
    lines: [["GK"], ["CB", "CB", "CB"], ["RM", "CM", "CDM", "CM", "LM"], ["ST", "ST"]],
  },
  "5-3-2": {
    name: "5-3-2",
    fa: "۵-۳-۲",
    style: "دفاعی",
    lines: [["GK"], ["RB", "CB", "CB", "CB", "LB"], ["CM", "CM", "CM"], ["ST", "ST"]],
  },
  "4-1-4-1": {
    name: "4-1-4-1",
    fa: "۴-۱-۴-۱",
    style: "کنترل و دفاع",
    lines: [["GK"], ["RB", "CB", "CB", "LB"], ["CDM"], ["RM", "CM", "CM", "LM"], ["ST"]],
  },
};

// Slot coordinates on pitch (x: 0-100 left->right is actually bottom->top; y: 0-100)
export function formationSlots(formation: string): { pos: string; x: number; y: number }[] {
  const f = FORMATIONS[formation] ?? FORMATIONS["4-3-3"];
  const slots: { pos: string; x: number; y: number }[] = [];
  const lineGap = 82 / (f.lines.length); // vertical distribution
  f.lines.forEach((line, li) => {
    const y = 6 + li * lineGap + (lineGap - 12) / 2;
    line.forEach((pos, pi) => {
      const x = line.length === 1 ? 50 : 12 + (76 * pi) / (line.length - 1);
      slots.push({ pos, x, y: Math.min(93, y) });
    });
  });
  return slots;
}

export function overallTier(overall: number): { fa: string; color: string; bg: string } {
  if (overall >= 90) return { fa: "فوق‌ستاره", color: "#ffd700", bg: "rgba(255,215,0,.15)" };
  if (overall >= 85) return { fa: "عالی", color: "#a78bfa", bg: "rgba(167,139,250,.15)" };
  if (overall >= 80) return { fa: "بسیار خوب", color: "#34d399", bg: "rgba(52,211,153,.15)" };
  if (overall >= 75) return { fa: "خوب", color: "#60a5fa", bg: "rgba(96,165,250,.15)" };
  if (overall >= 70) return { fa: "متوسط", color: "#9ca3af", bg: "rgba(156,163,175,.15)" };
  return { fa: "در حال پیشرفت", color: "#f97316", bg: "rgba(249,115,22,.15)" };
}

export function positionFa(pos: string): string {
  const map: Record<string, string> = {
    GK: "دروازه‌بان",
    RB: "دفاع راست",
    CB: "مدافع میانی",
    LB: "دفاع چپ",
    CDM: "هافبک دفاعی",
    CM: "هافبک میانی",
    CAM: "هافبک هجومی",
    RM: "هافبک راست",
    LM: "هافبک چپ",
    RW: "وینگر راست",
    LW: "وینگر چپ",
    ST: "مهاجم",
    CF: "مهاجم دوم",
  };
  return map[pos] ?? pos;
}

export function groupFa(g: string): string {
  const map: Record<string, string> = { GK: "دروازه‌بان", DEF: "مدافع", MID: "هافبک", FWD: "مهاجم" };
  return map[g] ?? g;
}

// Money formatting (Persian-friendly)
export function fmtMoney(v: number | null | undefined): string {
  if (v == null) return "€0";
  const abs = Math.abs(v);
  if (abs >= 1_000_000_000) return `€${(v / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) {
    const m = v / 1_000_000;
    return `€${m >= 100 ? Math.round(m) : m.toFixed(1)}M`;
  }
  if (abs >= 1_000) return `€${(v / 1_000).toFixed(1)}K`;
  return `€${Math.round(v).toLocaleString("en-US")}`;
}

export function fmtNum(v: number | null | undefined): string {
  if (v == null) return "0";
  if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (Math.abs(v) >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
  return `${v.toLocaleString("en-US")}`;
}

export function faDigits(s: string | number): string {
  const fa = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return String(s).replace(/[0-9]/g, (d) => fa[Number(d)]);
}

export type SkillSet = {
  pace?: number;
  shooting?: number;
  passing?: number;
  dribbling?: number;
  defending?: number;
  physical?: number;
  goalkeeping?: number;
  stamina?: number;
  vision?: number;
  heading?: number;
};

// Estimate overall from skills + position (used for youth & training growth)
export function calcOverall(pos: string, skills: SkillSet): number {
  const s = {
    pace: skills.pace ?? 60,
    shooting: skills.shooting ?? 60,
    passing: skills.passing ?? 60,
    dribbling: skills.dribbling ?? 60,
    defending: skills.defending ?? 60,
    physical: skills.physical ?? 60,
    goalkeeping: skills.goalkeeping ?? 40,
    stamina: skills.stamina ?? 65,
    vision: skills.vision ?? 60,
    heading: skills.heading ?? 60,
  };
  let ov = 65;
  if (pos === "GK") ov = s.goalkeeping * 0.6 + s.passing * 0.1 + s.physical * 0.15 + s.pace * 0.05 + s.stamina * 0.1;
  else if (["CB", "RB", "LB"].includes(pos))
    ov = s.defending * 0.35 + s.physical * 0.2 + s.pace * 0.15 + s.passing * 0.12 + s.heading * 0.08 + s.stamina * 0.1;
  else if (["CDM", "CM", "CAM", "RM", "LM"].includes(pos))
    ov = s.passing * 0.28 + s.dribbling * 0.16 + s.vision * 0.12 + s.defending * 0.1 + s.physical * 0.1 + s.pace * 0.12 + s.stamina * 0.12;
  else ov = s.shooting * 0.3 + s.dribbling * 0.16 + s.pace * 0.2 + s.passing * 0.1 + s.physical * 0.12 + s.stamina * 0.12;
  return Math.max(45, Math.min(99, Math.round(ov)));
}

export function marketValueFor(overall: number, age: number, posGroup: string): number {
  // exponential curve: ov 65 -> ~0.5M, 75 -> ~6M, 80 -> ~22M, 85 -> ~65M, 90 -> ~190M
  const t = Math.max(0, overall - 60);
  let base = Math.min(230_000_000, 150000 * Math.pow(1.27, t));
  if (posGroup === "GK") base *= 0.55;
  if (posGroup === "DEF") base *= 0.8;
  if (posGroup === "FWD") base *= 1.2;
  // age curve
  let ageMul = 1;
  if (age <= 20) ageMul = 1.35;
  else if (age <= 23) ageMul = 1.2;
  else if (age <= 27) ageMul = 1.1;
  else if (age <= 30) ageMul = 0.95;
  else if (age <= 32) ageMul = 0.7;
  else if (age <= 34) ageMul = 0.45;
  else ageMul = 0.25;
  const val = Math.round((base * ageMul) / 100000) * 100000;
  return Math.max(100000, Math.min(250_000_000, val));
}

export function wageFor(overall: number, value: number): number {
  const weekly = (value * 0.0016 * (0.7 + overall / 200));
  return Math.max(3000, Math.round(weekly / 500) * 500);
}

// Position compatibility penalty (0 = perfect, up to 12 penalty)
export function positionPenalty(playerPos: string, slotPos: string): number {
  if (playerPos === slotPos) return 0;
  const groups: Record<string, string> = {
    GK: "GK",
    RB: "DEF", CB: "DEF", LB: "DEF",
    CDM: "MID", CM: "MID", CAM: "MID", RM: "MID", LM: "MID",
    RW: "FWD", LW: "FWD", ST: "FWD", CF: "FWD",
  };
  const neighbors: Record<string, string[]> = {
    RB: ["CB", "RM", "LB"], CB: ["RB", "LB", "CDM"], LB: ["CB", "LM", "RB"],
    CDM: ["CM", "CB"], CM: ["CDM", "CAM", "RM", "LM"], CAM: ["CM", "CF", "ST"],
    RM: ["CM", "RW", "RB"], LM: ["CM", "LW", "LB"],
    RW: ["RM", "ST", "CF"], LW: ["LM", "ST", "CF"], ST: ["CF", "RW", "LW", "CAM"], CF: ["ST", "CAM"],
    GK: [],
  };
  if ((neighbors[playerPos] ?? []).includes(slotPos)) return 2;
  if (groups[playerPos] === groups[slotPos]) return 5;
  if (playerPos === "GK" || slotPos === "GK") return 25;
  return 9;
}

export const TRAINING_TYPES = [
  { id: "pace", fa: "سرعت", icon: "⚡", desc: "افزایش سرعت و شتاب" },
  { id: "strength", fa: "قدرت بدنی", icon: "💪", desc: "افزایش قدرت و استقامت" },
  { id: "shooting", fa: "شوت‌زنی", icon: "🎯", desc: "بهبود تمام‌کنندگی" },
  { id: "passing", fa: "پاس‌کاری", icon: "🔄", desc: "بهبود پاس و دید بازی" },
  { id: "dribbling", fa: "دریبل", icon: "🌀", desc: "بهبود دریبل و کنترل توپ" },
  { id: "defending", fa: "دفاع", icon: "🛡️", desc: "بهبود تکل و جای‌گیری" },
  { id: "goalkeeping", fa: "دروازه‌بانی", icon: "🧤", desc: "بهبود واکنش و مهار" },
  { id: "tactics", fa: "تاکتیک تیمی", icon: "📋", desc: "بهبود هماهنگی تیم" },
];

export const FACILITY_INFO: Record<string, { fa: string; icon: string; desc: string; maxLevel: number }> = {
  stadium: { fa: "ظرفیت ورزشگاه", icon: "🏟️", desc: "افزایش فروش بلیت", maxLevel: 5 },
  pitch: { fa: "چمن", icon: "🌱", desc: "بهبود کیفیت مسابقه", maxLevel: 5 },
  lights: { fa: "نورپردازی", icon: "💡", desc: "افزایش امکانات", maxLevel: 5 },
  vip: { fa: "جایگاه VIP", icon: "💎", desc: "درآمد بیشتر", maxLevel: 5 },
  shop: { fa: "فروشگاه", icon: "🛍️", desc: "درآمد جانبی", maxLevel: 5 },
  training: { fa: "مرکز تمرین", icon: "🏋️", desc: "پیشرفت سریع‌تر بازیکنان", maxLevel: 5 },
  medical: { fa: "مرکز پزشکی", icon: "🏥", desc: "کاهش زمان درمان", maxLevel: 5 },
  academy: { fa: "آکادمی", icon: "🌟", desc: "پرورش استعداد بهتر", maxLevel: 5 },
};

export function facilityCost(type: string, level: number): number {
  const base: Record<string, number> = {
    stadium: 8000000, pitch: 1500000, lights: 1200000, vip: 3000000,
    shop: 2000000, training: 4000000, medical: 2500000, academy: 3500000,
  };
  return Math.round((base[type] ?? 2000000) * Math.pow(2.2, level - 1));
}

export const STAFF_ROLES: Record<string, { fa: string; icon: string; desc: string }> = {
  head_coach: { fa: "سرمربی", icon: "🧠", desc: "افزایش قدرت تیم" },
  fitness: { fa: "مربی بدنساز", icon: "💪", desc: "کاهش خستگی، افزایش آمادگی" },
  gk_coach: { fa: "مربی دروازه‌بان", icon: "🧤", desc: "تقویت دروازه‌بان‌ها" },
  tactics: { fa: "مربی تاکتیک", icon: "📋", desc: "اثرگذاری بیشتر تاکتیک" },
  sporting: { fa: "مدیر ورزشی", icon: "💼", desc: "تخفیف نقل‌وانتقالات" },
  doctor: { fa: "پزشک", icon: "⚕️", desc: "درمان سریع‌تر مصدومیت" },
  scout: { fa: "استعدادیاب", icon: "🔭", desc: "استعدادهای بهتر آکادمی" },
};

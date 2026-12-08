import { positionPenalty } from "./game-utils";

export type SimPlayer = {
  id: number;
  name: string;
  position: string;
  positionGroup: string;
  overall: number;
  fitness: number;
  morale: number;
  form: number;
  injuryDays: number;
  suspension: number;
};

export type StarterSlot = {
  slot: number;
  playerId: number;
  pos: string;
  x: number;
  y: number;
};

export type LineupInput = {
  formation: string;
  mentality: string; // attacking | balanced | defensive | counter | possession
  starters: StarterSlot[];
  subs: number[];
};

export type TeamStrength = {
  attack: number;
  midfield: number;
  defense: number;
  gk: number;
  overall: number;
  bench: number;
  count: number;
  missing: number;
};

function effectiveRating(p: SimPlayer, slotPos?: string): number {
  let r = p.overall;
  if (slotPos) r -= positionPenalty(p.position, slotPos);
  // fitness 0..100 -> -8..+1
  r += ((p.fitness - 80) / 20) * 2.2;
  // morale 0..100 -> -3..+2
  r += ((p.morale - 60) / 40) * 2.5;
  // form 0..100 -> -2..+2
  r += ((p.form - 60) / 40) * 2;
  return Math.max(40, Math.min(99, r));
}

export function teamStrength(lineup: LineupInput, players: Map<number, SimPlayer>): TeamStrength {
  let att = 0, attN = 0, mid = 0, midN = 0, def = 0, defN = 0, gk = 0, gkN = 0;
  let sum = 0, n = 0;
  for (const s of lineup.starters) {
    const p = players.get(s.playerId);
    if (!p) continue;
    if (p.injuryDays > 0 || p.suspension > 0) continue; // unavailable plays like a hole
    const eff = effectiveRating(p, s.pos);
    sum += eff; n++;
    const g = p.positionGroup;
    if (s.pos === "GK" || g === "GK") { gk += eff; gkN++; }
    else if (["ST", "CF", "RW", "LW"].includes(s.pos)) { att += eff; attN++; }
    else if (["CB", "RB", "LB"].includes(s.pos)) { def += eff; defN++; }
    else { mid += eff; midN++; }
  }
  // bench quality
  let benchSum = 0, benchN = 0;
  for (const id of lineup.subs) {
    const p = players.get(id);
    if (!p || p.injuryDays > 0) continue;
    benchSum += effectiveRating(p);
    benchN++;
  }
  const avg = (v: number, c: number) => (c > 0 ? v / c : 60);
  const overall = n > 0 ? sum / n : 60;
  const bench = benchN > 0 ? benchSum / benchN : 60;
  // blend: starters 88% + bench 12%
  const blended = overall * 0.88 + bench * 0.12;
  // missing players penalty
  const missing = Math.max(0, 11 - n);
  const penalty = missing * 2.5;
  return {
    attack: avg(att, attN) - penalty * 0.4,
    midfield: avg(mid, midN) - penalty * 0.3,
    defense: avg(def, defN) - penalty * 0.4,
    gk: avg(gk, gkN) - (gkN === 0 ? 15 : 0),
    overall: blended - penalty,
    bench,
    count: n,
    missing,
  };
}

export type MatchEvent = {
  minute: number;
  type: "goal" | "yellow" | "red" | "injury" | "sub";
  team: "home" | "away";
  playerId?: number;
  playerName?: string;
  assistId?: number;
  assistName?: string;
  detail?: string;
};

export type MatchReport = {
  homeScore: number;
  awayScore: number;
  events: MatchEvent[];
  goalsHome: { minute: number; scorerId: number; scorerName: string; assistId?: number; assistName?: string }[];
  goalsAway: { minute: number; scorerId: number; scorerName: string; assistId?: number; assistName?: string }[];
  possessionHome: number;
  possessionAway: number;
  shotsHome: number;
  shotsAway: number;
  onTargetHome: number;
  onTargetAway: number;
  cornersHome: number;
  cornersAway: number;
  foulsHome: number;
  foulsAway: number;
  ratings: Record<number, number>;
  motmId: number | null;
  motmName: string;
  injuries: { playerId: number; name: string; days: number; type: string }[];
  suspendedNext: number[];
  fitnessLoss: Record<number, number>;
  scorersText: string[];
};

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function randInt(min: number, max: number): number {
  return Math.floor(rand(min, max + 1));
}

function poisson(lambda: number): number {
  const l = Math.exp(-lambda);
  let k = 0, p = 1;
  do {
    k++;
    p *= Math.random();
  } while (p > l);
  return k - 1;
}

function pickWeighted<T>(items: T[], weights: number[]): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

const GOAL_WEIGHT: Record<string, number> = {
  ST: 30, CF: 24, RW: 16, LW: 16, CAM: 12, CM: 7, RM: 8, LM: 8,
  CDM: 4, CB: 4, RB: 3, LB: 3, GK: 0.2,
};

const ASSIST_WEIGHT: Record<string, number> = {
  ST: 8, CF: 12, RW: 20, LW: 20, CAM: 22, CM: 16, RM: 16, LM: 16,
  CDM: 8, CB: 3, RB: 8, LB: 8, GK: 1,
};

const INJURY_TYPES = ["مصدومیت عضلانی", "آسیب مچ پا", "کشیدگی همسترینگ", "ضرب‌دیدگی زانو", "خستگی شدید عضلانی"];

export function mentalityMods(mentality: string): { att: number; mid: number; def: number; poss: number } {
  switch (mentality) {
    case "attacking": return { att: 2.2, mid: 0.4, def: -1.2, poss: 1 };
    case "defensive": return { att: -1.6, mid: -0.4, def: 2.2, poss: -3 };
    case "counter": return { att: 0.8, mid: -0.6, def: 1.0, poss: -4 };
    case "possession": return { att: 0.4, mid: 1.6, def: 0.2, poss: 5 };
    default: return { att: 0, mid: 0, def: 0, poss: 0 };
  }
}

export function simulateMatch(
  homeLineup: LineupInput,
  awayLineup: LineupInput,
  homePlayers: Map<number, SimPlayer>,
  awayPlayers: Map<number, SimPlayer>,
  opts: { homeAdvantage?: boolean; competition?: string } = {}
): MatchReport {
  const hs = teamStrength(homeLineup, homePlayers);
  const as = teamStrength(awayLineup, awayPlayers);
  const hm = mentalityMods(homeLineup.mentality);
  const am = mentalityMods(awayLineup.mentality);

  const homeAtt = hs.attack + hm.att;
  const homeDef = hs.defense + hm.def;
  const homeMid = hs.midfield + hm.mid;
  const awayAtt = as.attack + am.att;
  const awayDef = as.defense + am.def;
  const awayMid = as.midfield + am.mid;

  const homeEdge = opts.homeAdvantage === false ? 0 : 1.6;

  // expected goals
  let xgHome = 1.42 + (homeAtt - awayDef) * 0.16 + (homeMid - awayMid) * 0.07 + homeEdge * 0.14 + (hs.gk - 75) * 0.004;
  let xgAway = 1.22 + (awayAtt - homeDef) * 0.16 + (awayMid - homeMid) * 0.07 - homeEdge * 0.1 + (as.gk - 75) * 0.004;
  // gk shot-stopping reduces opponent xg
  xgHome *= 1 - Math.max(-0.12, Math.min(0.18, (as.gk - 78) * 0.012));
  xgAway *= 1 - Math.max(-0.12, Math.min(0.18, (hs.gk - 78) * 0.012));
  // underdog luck: small chance boost
  if (Math.random() < 0.12) {
    if (hs.overall < as.overall) xgHome += rand(0.3, 0.9);
    else xgAway += rand(0.3, 0.9);
  }
  xgHome = Math.max(0.15, xgHome);
  xgAway = Math.max(0.1, xgAway);

  const homeScore = poisson(xgHome);
  const awayScore = poisson(xgAway);

  // goal minutes + scorers
  const events: MatchEvent[] = [];
  const goalsHome: MatchReport["goalsHome"] = [];
  const goalsAway: MatchReport["goalsAway"] = [];

  const homeStarters = homeLineup.starters
    .map((s) => ({ slot: s, p: homePlayers.get(s.playerId) }))
    .filter((x) => x.p && x.p.injuryDays <= 0 && x.p.suspension <= 0) as { slot: StarterSlot; p: SimPlayer }[];
  const awayStarters = awayLineup.starters
    .map((s) => ({ slot: s, p: awayPlayers.get(s.playerId) }))
    .filter((x) => x.p && x.p.injuryDays <= 0 && x.p.suspension <= 0) as { slot: StarterSlot; p: SimPlayer }[];

  const usedMinutes = new Set<number>();
  const minute = () => {
    let m = randInt(1, 90);
    let guard = 0;
    while (usedMinutes.has(m) && guard++ < 20) m = randInt(1, 90);
    usedMinutes.add(m);
    return m;
  };

  const scoreGoal = (
    side: "home" | "away",
    starters: { slot: StarterSlot; p: SimPlayer }[],
    target: MatchReport["goalsHome"]
  ) => {
    if (starters.length === 0) return;
    const weights = starters.map(
      (s) => (GOAL_WEIGHT[s.slot.pos] ?? 5) * (0.6 + (s.p.overall - 65) / 30) * (0.7 + s.p.form / 200)
    );
    const scorer = pickWeighted(starters, weights);
    let assist: { slot: StarterSlot; p: SimPlayer } | undefined;
    if (Math.random() < 0.62 && starters.length > 1) {
      const others = starters.filter((s) => s.p.id !== scorer.p.id);
      const aw = others.map((s) => ASSIST_WEIGHT[s.slot.pos] ?? 5);
      assist = pickWeighted(others, aw);
    }
    const m = minute();
    target.push({
      minute: m,
      scorerId: scorer.p.id,
      scorerName: scorer.p.name,
      assistId: assist?.p.id,
      assistName: assist?.p.name,
    });
    events.push({
      minute: m, type: "goal", team: side,
      playerId: scorer.p.id, playerName: scorer.p.name,
      assistId: assist?.p.id, assistName: assist?.p.name,
    });
  };

  for (let i = 0; i < homeScore; i++) scoreGoal("home", homeStarters, goalsHome);
  for (let i = 0; i < awayScore; i++) scoreGoal("away", awayStarters, goalsAway);

  // cards
  const nYellowHome = Math.random() < 0.75 ? randInt(0, 3) : randInt(0, 1);
  const nYellowAway = Math.random() < 0.8 ? randInt(0, 3) : randInt(0, 2);
  const carded = new Set<number>();
  const addCards = (side: "home" | "away", starters: { p: SimPlayer }[], n: number) => {
    for (let i = 0; i < n && starters.length > 0; i++) {
      const cand = starters[randInt(0, starters.length - 1)];
      if (carded.has(cand.p.id)) continue;
      carded.add(cand.p.id);
      // second yellow -> red (rare)
      const red = Math.random() < 0.06;
      events.push({ minute: minute(), type: red ? "red" : "yellow", team: side, playerId: cand.p.id, playerName: cand.p.name });
    }
  };
  addCards("home", homeStarters, nYellowHome);
  addCards("away", awayStarters, nYellowAway);

  events.sort((a, b) => a.minute - b.minute);

  // possession & shots
  const midDiff = homeMid - awayMid + (hm.poss - am.poss) * 0.4 + homeEdge * 0.4;
  const possessionHome = Math.max(28, Math.min(72, Math.round(50 + midDiff * 1.7 + rand(-3, 3))));
  const possessionAway = 100 - possessionHome;
  const shotsHome = Math.max(homeScore, Math.round(homeScore + xgHome * 2.6 + rand(0, 5)));
  const shotsAway = Math.max(awayScore, Math.round(awayScore + xgAway * 2.6 + rand(0, 5)));
  const onTargetHome = Math.min(shotsHome, Math.round(homeScore + rand(0, shotsHome * 0.35)));
  const onTargetAway = Math.min(shotsAway, Math.round(awayScore + rand(0, shotsAway * 0.35)));
  const cornersHome = randInt(1, Math.max(2, Math.round(shotsHome * 0.5)));
  const cornersAway = randInt(1, Math.max(2, Math.round(shotsAway * 0.5)));

  // ratings
  const ratings: Record<number, number> = {};
  const scorers = new Set<number>();
  const assisters = new Set<number>();
  [...goalsHome, ...goalsAway].forEach((g) => {
    scorers.add(g.scorerId);
    if (g.assistId) assisters.add(g.assistId);
  });
  const ratePlayers = (starters: { p: SimPlayer }[], scored: number, conceded: number, won: boolean) => {
    for (const s of starters) {
      let r = 6.3 + rand(-0.5, 0.5) + (won ? 0.35 : scored > conceded ? 0.2 : conceded > scored ? -0.35 : 0);
      if (scorers.has(s.p.id)) r += 1.1 + rand(0, 0.7);
      if (assisters.has(s.p.id)) r += 0.7 + rand(0, 0.4);
      if (s.p.positionGroup === "DEF" || s.p.position === "GK") {
        if (conceded === 0) r += 0.7;
        else r -= conceded * 0.18;
      }
      const ev = events.find((e) => e.playerId === s.p.id && (e.type === "red" || e.type === "yellow"));
      if (ev?.type === "red") r -= 1.6;
      else if (ev?.type === "yellow") r -= 0.3;
      ratings[s.p.id] = Math.max(4.5, Math.min(10, Math.round(r * 10) / 10));
    }
  };
  ratePlayers(homeStarters, homeScore, awayScore, homeScore > awayScore);
  ratePlayers(awayStarters, awayScore, homeScore, awayScore > homeScore);

  let motmId: number | null = null;
  let motmName = "";
  let best = 0;
  for (const s of [...homeStarters, ...awayStarters]) {
    const r = ratings[s.p.id] ?? 0;
    if (r > best) { best = r; motmId = s.p.id; motmName = s.p.name; }
  }

  // injuries (slightly higher for low fitness)
  const injuries: MatchReport["injuries"] = [];
  const maybeInjure = (starters: { p: SimPlayer }[], side: "home" | "away") => {
    for (const s of starters) {
      const risk = 0.012 + (100 - s.p.fitness) * 0.0006;
      if (Math.random() < risk && injuries.length < 2) {
        const days = randInt(3, 21);
        const type = INJURY_TYPES[randInt(0, INJURY_TYPES.length - 1)];
        injuries.push({ playerId: s.p.id, name: s.p.name, days, type });
        events.push({ minute: randInt(20, 89), type: "injury", team: side, playerId: s.p.id, playerName: s.p.name, detail: type });
      }
    }
  };
  maybeInjure(homeStarters, "home");
  maybeInjure(awayStarters, "away");

  // suspensions: red cards + accumulated handled at DB level; mark reds
  const suspendedNext: number[] = events.filter((e) => e.type === "red" && e.playerId).map((e) => e.playerId as number);

  // fitness loss
  const fitnessLoss: Record<number, number> = {};
  for (const s of [...homeStarters, ...awayStarters]) {
    fitnessLoss[s.p.id] = randInt(7, 16);
  }

  const scorersText = events
    .filter((e) => e.type === "goal")
    .map((e) => `${e.minute}' ${e.playerName}${e.assistName ? ` (پاس: ${e.assistName})` : ""}`);

  return {
    homeScore, awayScore, events, goalsHome, goalsAway,
    possessionHome, possessionAway,
    shotsHome, shotsAway, onTargetHome, onTargetAway,
    cornersHome, cornersAway,
    foulsHome: nYellowHome + randInt(4, 9), foulsAway: nYellowAway + randInt(4, 9),
    ratings, motmId, motmName, injuries, suspendedNext, fitnessLoss, scorersText,
  };
}

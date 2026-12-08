import {
  pgTable,
  serial,
  integer,
  bigint,
  text,
  boolean,
  timestamp,
  jsonb,
  real,
  index,
} from "drizzle-orm/pg-core";

// ============ USERS ============
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  telegramId: text("telegram_id").notNull().unique(),
  firstName: text("first_name").notNull().default(""),
  lastName: text("last_name").notNull().default(""),
  username: text("username").notNull().default(""),
  photoUrl: text("photo_url").notNull().default(""),
  clubId: integer("club_id"),
  isAdmin: boolean("is_admin").notNull().default(false),
  isBlocked: boolean("is_blocked").notNull().default(false),
  xp: integer("xp").notNull().default(0),
  level: integer("level").notNull().default(1),
  coins: integer("coins").notNull().default(100),
  vipUntil: timestamp("vip_until"),
  theme: text("theme").notNull().default("emerald"),
  frame: text("frame").notNull().default("none"),
  title: text("title").notNull().default(""),
  lastDailyClaim: text("last_daily_claim").notNull().default(""),
  dailyStreak: integer("daily_streak").notNull().default(0),
  totalLogins: integer("total_logins").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  lastActive: timestamp("last_active").notNull().defaultNow(),
});

// ============ CLUBS ============
export const clubs = pgTable("clubs", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(), // Real Madrid
  faName: text("fa_name").notNull().default(""), // رئال مادرید
  shortName: text("short_name").notNull().default(""), // RMA
  country: text("country").notNull().default(""),
  faCountry: text("fa_country").notNull().default(""),
  league: text("league").notNull().default(""), // La Liga
  faLeague: text("fa_league").notNull().default(""),
  city: text("city").notNull().default(""),
  stadium: text("stadium").notNull().default(""),
  capacity: integer("capacity").notNull().default(40000),
  color1: text("color1").notNull().default("#10b981"),
  color2: text("color2").notNull().default("#064e3b"),
  balance: bigint("balance", { mode: "number" }).notNull().default(100000000),
  fans: integer("fans").notNull().default(100000),
  reputation: integer("reputation").notNull().default(70),
  power: integer("power").notNull().default(75),
  marketValue: bigint("market_value", { mode: "number" }).notNull().default(0),
  ownerId: integer("owner_id"),
  wins: integer("wins").notNull().default(0),
  draws: integer("draws").notNull().default(0),
  losses: integer("losses").notNull().default(0),
  goalsFor: integer("goals_for").notNull().default(0),
  goalsAgainst: integer("goals_against").notNull().default(0),
  points: integer("points").notNull().default(0),
  trophies: integer("trophies").notNull().default(0),
  titles: jsonb("titles").notNull().default([]),
  facilities: jsonb("facilities").notNull().default({
    stadium: 1,
    pitch: 1,
    lights: 1,
    vip: 1,
    shop: 1,
    training: 1,
    medical: 1,
    academy: 1,
  }),
  ticketPrice: integer("ticket_price").notNull().default(35),
  sponsorName: text("sponsor_name").notNull().default(""),
  sponsorWeekly: integer("sponsor_weekly").notNull().default(250000),
  morale: integer("morale").notNull().default(70),
  aiManaged: boolean("ai_managed").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ============ PLAYERS (real footballers) ============
export const players = pgTable(
  "players",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    age: integer("age").notNull().default(25),
    nationality: text("nationality").notNull().default(""),
    faNationality: text("fa_nationality").notNull().default(""),
    position: text("position").notNull().default("CM"),
    positionGroup: text("position_group").notNull().default("MID"),
    clubId: integer("club_id"),
    originalClub: text("original_club").notNull().default(""),
    shirtNumber: integer("shirt_number").notNull().default(0),
    overall: integer("overall").notNull().default(75),
    marketValue: bigint("market_value", { mode: "number" }).notNull().default(1000000),
    wage: integer("wage").notNull().default(50000),
    contractYears: integer("contract_years").notNull().default(3),
    releaseClause: bigint("release_clause", { mode: "number" }).notNull().default(0),
    fitness: integer("fitness").notNull().default(100),
    morale: integer("morale").notNull().default(70),
    form: integer("form").notNull().default(70),
    injuryDays: integer("injury_days").notNull().default(0),
    injuryType: text("injury_type").notNull().default(""),
    suspension: integer("suspension").notNull().default(0),
    yellowCards: integer("yellow_cards").notNull().default(0),
    goals: integer("goals").notNull().default(0),
    assists: integer("assists").notNull().default(0),
    appearances: integer("appearances").notNull().default(0),
    avgRating: real("avg_rating").notNull().default(6.8),
    skills: jsonb("skills").notNull().default({}),
    isYouth: boolean("is_youth").notNull().default(false),
    isPlaceholder: boolean("is_placeholder").notNull().default(false),
    isTransferListed: boolean("is_transfer_listed").notNull().default(false),
    askingPrice: bigint("asking_price", { mode: "number" }),
    isLoanListed: boolean("is_loan_listed").notNull().default(false),
    photoHue: integer("photo_hue").notNull().default(150),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("players_club_idx").on(t.clubId), index("players_overall_idx").on(t.overall)]
);

// ============ LINEUPS ============
export const lineups = pgTable("lineups", {
  id: serial("id").primaryKey(),
  clubId: integer("club_id").notNull().unique(),
  formation: text("formation").notNull().default("4-3-3"),
  mentality: text("mentality").notNull().default("balanced"),
  starters: jsonb("starters").notNull().default([]),
  subs: jsonb("subs").notNull().default([]),
  captainId: integer("captain_id"),
  penaltyId: integer("penalty_id"),
  freeKickId: integer("free_kick_id"),
  cornerId: integer("corner_id"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ============ SEASONS / LEAGUES / STANDINGS ============
export const seasons = pgTable("seasons", {
  id: serial("id").primaryKey(),
  number: integer("number").notNull().unique(),
  name: text("name").notNull().default(""),
  status: text("status").notNull().default("active"),
  startDate: timestamp("start_date").notNull().defaultNow(),
  endDate: timestamp("end_date"),
  championClubId: integer("champion_club_id"),
  currentRound: integer("current_round").notNull().default(1),
});

export const leagues = pgTable("leagues", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default(""),
  faName: text("fa_name").notNull().default(""),
  country: text("country").notNull().default(""),
  seasonId: integer("season_id").notNull().default(1),
  type: text("type").notNull().default("league"),
  status: text("status").notNull().default("active"),
  rules: jsonb("rules").notNull().default({ winPoints: 3, drawPoints: 1, legs: 2 }),
});

export const standings = pgTable("standings", {
  id: serial("id").primaryKey(),
  leagueId: integer("league_id").notNull(),
  clubId: integer("club_id").notNull(),
  played: integer("played").notNull().default(0),
  won: integer("won").notNull().default(0),
  drawn: integer("drawn").notNull().default(0),
  lost: integer("lost").notNull().default(0),
  gf: integer("gf").notNull().default(0),
  ga: integer("ga").notNull().default(0),
  points: integer("points").notNull().default(0),
});

// ============ MATCHES ============
export const matches = pgTable(
  "matches",
  {
    id: serial("id").primaryKey(),
    leagueId: integer("league_id"),
    seasonId: integer("season_id").notNull().default(1),
    round: integer("round").notNull().default(1),
    roundName: text("round_name").notNull().default(""),
    competition: text("competition").notNull().default("league"),
    competitionFa: text("competition_fa").notNull().default("لیگ"),
    homeClubId: integer("home_club_id").notNull(),
    awayClubId: integer("away_club_id").notNull(),
    homeScore: integer("home_score"),
    awayScore: integer("away_score"),
    status: text("status").notNull().default("scheduled"),
    scheduledAt: timestamp("scheduled_at").notNull().defaultNow(),
    playedAt: timestamp("played_at"),
    report: jsonb("report"),
    incomeHome: integer("income_home").notNull().default(0),
  },
  (t) => [
    index("matches_home_idx").on(t.homeClubId),
    index("matches_away_idx").on(t.awayClubId),
    index("matches_status_idx").on(t.status),
  ]
);

// ============ TRANSFERS ============
export const transfers = pgTable("transfers", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").notNull(),
  fromClubId: integer("from_club_id").notNull(),
  type: text("type").notNull().default("sale"),
  askingPrice: bigint("asking_price", { mode: "number" }).notNull().default(0),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const transferOffers = pgTable("transfer_offers", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").notNull(),
  fromClubId: integer("from_club_id").notNull(),
  toClubId: integer("to_club_id"),
  transferId: integer("transfer_id"),
  amount: bigint("amount", { mode: "number" }).notNull().default(0),
  status: text("status").notNull().default("pending"),
  message: text("message").notNull().default(""),
  isLoan: boolean("is_loan").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  decidedAt: timestamp("decided_at"),
});

export const transferHistory = pgTable("transfer_history", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").notNull(),
  playerName: text("player_name").notNull().default(""),
  fromClubId: integer("from_club_id"),
  fromClubName: text("from_club_name").notNull().default(""),
  toClubId: integer("to_club_id").notNull(),
  toClubName: text("to_club_name").notNull().default(""),
  amount: bigint("amount", { mode: "number" }).notNull().default(0),
  type: text("type").notNull().default("transfer"),
  seasonId: integer("season_id").notNull().default(1),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ============ FINANCE ============
export const transactions = pgTable(
  "transactions",
  {
    id: serial("id").primaryKey(),
    clubId: integer("club_id").notNull(),
    kind: text("kind").notNull().default("income"),
    category: text("category").notNull().default("other"),
    amount: bigint("amount", { mode: "number" }).notNull().default(0),
    balanceAfter: bigint("balance_after", { mode: "number" }),
    description: text("description").notNull().default(""),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("tx_club_idx").on(t.clubId)]
);

// ============ NOTIFICATIONS & NEWS ============
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"),
  clubId: integer("club_id"),
  title: text("title").notNull().default(""),
  body: text("body").notNull().default(""),
  type: text("type").notNull().default("info"),
  icon: text("icon").notNull().default("📌"),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const news = pgTable("news", {
  id: serial("id").primaryKey(),
  title: text("title").notNull().default(""),
  body: text("body").notNull().default(""),
  tag: text("tag").notNull().default("general"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ============ STAFF / SOCIAL / SHOP ============
export const staff = pgTable("staff", {
  id: serial("id").primaryKey(),
  clubId: integer("club_id").notNull(),
  role: text("role").notNull().default("head_coach"),
  name: text("name").notNull().default(""),
  level: integer("level").notNull().default(1),
  salary: integer("salary").notNull().default(20000),
  effect: integer("effect").notNull().default(2),
  hiredAt: timestamp("hired_at").notNull().defaultNow(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  fromUserId: integer("from_user_id").notNull(),
  toUserId: integer("to_user_id").notNull(),
  body: text("body").notNull().default(""),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const challenges = pgTable("challenges", {
  id: serial("id").primaryKey(),
  fromClubId: integer("from_club_id").notNull(),
  toClubId: integer("to_club_id").notNull(),
  status: text("status").notNull().default("pending"),
  matchId: integer("match_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default(""),
  faName: text("fa_name").notNull().default(""),
  description: text("description").notNull().default(""),
  price: integer("price").notNull().default(100),
  kind: text("kind").notNull().default("vip"),
  payload: jsonb("payload").notNull().default({}),
  isActive: boolean("is_active").notNull().default(true),
});

export const purchases = pgTable("purchases", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  productId: integer("product_id").notNull(),
  price: integer("price").notNull().default(0),
  status: text("status").notNull().default("completed"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const dailyRewards = pgTable("daily_rewards", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  dayDate: text("day_date").notNull().default(""),
  streak: integer("streak").notNull().default(1),
  rewardCoins: integer("reward_coins").notNull().default(0),
  rewardCash: bigint("reward_cash", { mode: "number" }).notNull().default(0),
  claimedAt: timestamp("claimed_at").notNull().defaultNow(),
});

export const scouts = pgTable("scouts", {
  id: serial("id").primaryKey(),
  clubId: integer("club_id").notNull(),
  report: text("report").notNull().default(""),
  youthId: integer("youth_id"),
  status: text("status").notNull().default("new"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

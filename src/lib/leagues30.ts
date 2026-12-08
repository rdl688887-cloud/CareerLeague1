// CareerLeague1 — 30 famous world leagues database (2026/27 draft).
// [clubName, faName, reputation]. Duplicates removed (Wolfsberger, Górnik).
// Existing 25 clubs keep their full metadata from seed-data; new clubs get
// curated meta (CLUB_META) or generated defaults. Squads: STAR_SQUADS (real)
// for famous clubs, clearly-marked placeholders for the rest.

import type { PlayerSeed } from "./seed-data";

export type League30 = {
  league: string;
  faLeague: string;
  country: string;
  faCountry: string;
  nat: string; // default nationality key
  capital: string;
  clubs: [string, string, number, string?, string?, string?][]; // name, fa, rep, country?, faCountry?, nat?
};

export const LEAGUES30: League30[] = [
  {
    league: "Premier League", faLeague: "لیگ برتر انگلیس", country: "England", faCountry: "انگلیس", nat: "England", capital: "London",
    clubs: [
      ["Arsenal", "آرسنال", 90], ["Manchester City", "منچسترسیتی", 95], ["Manchester United", "منچستریونایتد", 86],
      ["Liverpool", "لیورپول", 91], ["Chelsea", "چلسی", 85], ["Tottenham Hotspur", "تاتنهام", 85],
      ["Newcastle United", "نیوکاسل", 84], ["Aston Villa", "استون ویلا", 83], ["West Ham United", "وستهام", 78],
      ["Everton", "اورتون", 76], ["Fulham", "فولام", 76], ["Crystal Palace", "کریستال پالاس", 75],
      ["Brighton", "برایتون", 78], ["Brentford", "برنتفورد", 75], ["Bournemouth", "بورنموث", 74],
      ["Nottingham Forest", "ناتینگهام فارست", 77], ["Leeds United", "لیدز یونایتد", 74], ["Sunderland", "ساندرلند", 72],
      ["Coventry City", "کاونتری سیتی", 70], ["Hull City", "هال سیتی", 69],
    ],
  },
  {
    league: "La Liga", faLeague: "لالیگا اسپانیا", country: "Spain", faCountry: "اسپانیا", nat: "Spain", capital: "Madrid",
    clubs: [
      ["Real Madrid", "رئال مادرید", 97], ["Barcelona", "بارسلونا", 92], ["Atlético Madrid", "اتلتیکو مادرید", 87],
      ["Sevilla", "سویا", 78], ["Valencia", "والنسیا", 78], ["Villarreal", "ویارئال", 81],
      ["Real Sociedad", "رئال سوسیداد", 80], ["Athletic Bilbao", "اتلتیک بیلبائو", 81], ["Real Betis", "رئال بتیس", 79],
      ["Getafe", "ختافه", 73], ["Celta Vigo", "سلتاویگو", 74], ["Espanyol", "اسپانیول", 73],
      ["Osasuna", "اوساسونا", 73], ["Rayo Vallecano", "رایو وایکانو", 74], ["Alavés", "آلاوس", 71],
      ["Levante", "لوانته", 72], ["Elche", "الچه", 71], ["Deportivo La Coruña", "دپورتیوو لاکرونیا", 72],
      ["Racing Santander", "ریسینگ سانتاندر", 70], ["Málaga", "مالاگا", 70],
    ],
  },
  {
    league: "Bundesliga", faLeague: "بوندس‌لیگا آلمان", country: "Germany", faCountry: "آلمان", nat: "Germany", capital: "Berlin",
    clubs: [
      ["Bayern Munich", "بایرن مونیخ", 93], ["Borussia Dortmund", "دورتموند", 85], ["Bayer Leverkusen", "لورکوزن", 87],
      ["RB Leipzig", "لایپزیگ", 82], ["VfB Stuttgart", "اشتوتگارت", 80], ["Eintracht Frankfurt", "آینتراخت فرانکفورت", 80],
      ["SC Freiburg", "فرایبورگ", 77], ["Werder Bremen", "وردربرمن", 76], ["FC Augsburg", "آگزبورگ", 73],
      ["Mainz 05", "ماینتس", 74], ["Hamburger SV", "هامبورگ", 75], ["FC Köln", "کلن", 74],
      ["Hoffenheim", "هوفنهایم", 75], ["Union Berlin", "یونیون برلین", 75], ["Borussia Mönchengladbach", "مونشن‌گلادباخ", 76],
      ["Schalke 04", "شالکه", 74], ["SC Paderborn", "پادربورن", 70], ["SV Elversberg", "الورسبرگ", 69],
    ],
  },
  {
    league: "Serie A", faLeague: "سری آ ایتالیا", country: "Italy", faCountry: "ایتالیا", nat: "Italy", capital: "Rome",
    clubs: [
      ["Inter", "اینتر", 89], ["AC Milan", "میلان", 86], ["Juventus", "یوونتوس", 85],
      ["Napoli", "ناپولی", 85], ["AS Roma", "آاس رم", 82], ["Lazio", "لاتزیو", 82],
      ["Atalanta", "آتالانتا", 83], ["Fiorentina", "فیورنتینا", 80], ["Bologna", "بولونیا", 79],
      ["Torino", "تورینو", 75], ["Genoa", "جنوا", 74], ["Udinese", "اودینزه", 74],
      ["Cagliari", "کالیاری", 72], ["Lecce", "لچه", 71], ["Sassuolo", "ساسولو", 73],
      ["Parma", "پارما", 72], ["Como", "کومو", 73], ["Frosinone", "فروزینونه", 70],
      ["Monza", "مونزا", 71], ["Venezia", "ونتزیا", 70],
    ],
  },
  {
    league: "Ligue 1", faLeague: "لیگ یک فرانسه", country: "France", faCountry: "فرانسه", nat: "France", capital: "Paris",
    clubs: [
      ["Paris Saint-Germain", "پاری‌سن‌ژرمن", 90], ["Marseille", "مارسی", 80], ["Lyon", "لیون", 79],
      ["Monaco", "موناکو", 82], ["Lille", "لیل", 81], ["Nice", "نیس", 78],
      ["Rennes", "رن", 77], ["Lens", "لانس", 77], ["Strasbourg", "استراسبورگ", 75],
      ["Toulouse", "تولوز", 74], ["Brest", "برست", 74], ["Lorient", "لوریان", 72],
      ["Angers", "آنژه", 71], ["Auxerre", "اوسر", 70], ["Le Havre", "لو آور", 70],
      ["Paris FC", "پاریس اف‌سی", 71], ["Troyes", "تروا", 69], ["Le Mans", "لومان", 68],
    ],
  },
  {
    league: "Eredivisie", faLeague: "لیگ هلند", country: "Netherlands", faCountry: "هلند", nat: "Netherlands", capital: "Amsterdam",
    clubs: [
      ["Ajax", "آژاکس", 80], ["PSV", "پی‌اس‌وی آیندهوون", 83], ["Feyenoord", "فاینورد", 81],
      ["AZ Alkmaar", "آلکمار", 77], ["FC Twente", "توئنته", 76], ["FC Utrecht", "اوترخت", 75],
      ["FC Groningen", "خرونینگن", 72], ["Heerenveen", "هیرنفین", 72], ["Sparta Rotterdam", "اسپارتا روتردام", 71],
      ["Fortuna Sittard", "فورتونا سیتارد", 70], ["PEC Zwolle", "زووله", 70], ["Go Ahead Eagles", "گو اهد ایگلز", 71],
      ["Excelsior", "اکسلسیور", 69], ["NEC Nijmegen", "نایمخن", 71], ["SC Cambuur", "کامبور", 68],
      ["Willem II", "ویلم دوم", 69], ["Telstar", "تلستار", 67], ["ADO Den Haag", "دن هاخ", 68],
    ],
  },
  {
    league: "Primeira Liga", faLeague: "لیگ پرتغال", country: "Portugal", faCountry: "پرتغال", nat: "Portugal", capital: "Lisbon",
    clubs: [
      ["Benfica", "بنفیکا", 81], ["FC Porto", "پورتو", 80], ["Sporting CP", "اسپورتینگ لیسبون", 84],
      ["Braga", "براگا", 78], ["Vitória SC", "ویتوریا گیمارش", 73], ["Famalicão", "فامالیکائو", 71],
      ["Moreirense", "موریرنزه", 70], ["Gil Vicente", "ژیل ویسنته", 70], ["Rio Ave", "ریو آوه", 70],
      ["Casa Pia", "کاسا پیا", 69], ["Arouca", "آروکا", 69], ["Estoril", "استوریل", 70],
      ["Santa Clara", "سانتا کلارا", 69], ["Nacional", "ناسیونال", 68], ["Farense", "فارنسی", 68],
      ["AVS", "آوس", 67], ["Tondela", "تونلا", 68], ["Leixões", "لیشوئس", 67],
    ],
  },
  {
    league: "Süper Lig", faLeague: "سوپرلیگ ترکیه", country: "Turkey", faCountry: "ترکیه", nat: "Turkey", capital: "Ankara",
    clubs: [
      ["Galatasaray", "گالاتاسرای", 82], ["Fenerbahçe", "فنرباغچه", 82], ["Beşiktaş", "بشیکتاش", 80],
      ["Trabzonspor", "ترابزون‌اسپور", 77], ["İstanbul Başakşehir", "باشاک‌شهیر", 74], ["İstanbulspor", "استانبول‌اسپور", 69],
      ["Adana Demirspor", "آدانا دمیر‌اسپور", 71], ["Antalyaspor", "آنتالیا‌اسپور", 71], ["Konyaspor", "قونیه‌اسپور", 71],
      ["Kayserispor", "کایسری‌اسپور", 70], ["Sivasspor", "سیواس‌اسپور", 70], ["Çaykur Rizespor", "ریزه‌اسپور", 70],
      ["Alanyaspor", "آلانیا‌اسپور", 71], ["Gaziantep FK", "غازی‌آنتپ", 70], ["Samsunspor", "سامسون‌اسپور", 72],
      ["Gençlerbirliği", "گنچلربیرلیغی", 69], ["Eyüpspor", "ایوب‌اسپور", 70], ["Kocaelispor", "کوجالی‌اسپور", 69],
    ],
  },
  {
    league: "Saudi Pro League", faLeague: "لیگ عربستان", country: "Saudi Arabia", faCountry: "عربستان", nat: "SaudiArabia", capital: "Riyadh",
    clubs: [
      ["Al Hilal", "الهلال", 84], ["Al Nassr", "النصر", 84], ["Al Ittihad", "الاتحاد", 82],
      ["Al Ahli", "الاهلی", 81], ["Al Shabab", "الشباب", 76], ["Al Ettifaq", "الاتفاق", 74],
      ["Al Taawoun", "التعاون", 73], ["Al Fateh", "الفتح", 71], ["Al Raed", "الرائد", 70],
      ["Damac", "ضمک", 70], ["Al Khaleej", "الخلیج", 69], ["Al Wehda", "الوحده", 70],
      ["Al Fayha", "الفیحاء", 69], ["Al Okhdood", "الاخدود", 68], ["Al Najma", "النجمه", 67],
      ["NEOM SC", "نیوم", 72], ["Al Hazem", "الحزم", 68], ["Al Qadsiah", "القادسیه", 73],
    ],
  },
  {
    league: "MLS", faLeague: "لیگ آمریکا", country: "USA", faCountry: "آمریکا", nat: "USA", capital: "Washington",
    clubs: [
      ["Inter Miami", "اینتر میامی", 80], ["LAFC", "لس‌آنجلس اف‌سی", 77], ["LA Galaxy", "لس‌آنجلس گلکسی", 76],
      ["New York City FC", "نیویورک سیتی", 75], ["New York Red Bulls", "نیویورک رد بولز", 75], ["Atlanta United", "آتلانتا یونایتد", 75],
      ["Seattle Sounders", "سیاتل ساندرز", 75], ["Portland Timbers", "پورتلند تیمبرز", 73], ["Orlando City", "اورلاندو سیتی", 73],
      ["Philadelphia Union", "فیلادلفیا یونیون", 74], ["D.C. United", "دی‌سی یونایتد", 72], ["New England Revolution", "نیوانگلند رولوشن", 72],
      ["Toronto FC", "تورنتو اف‌سی", 73, "Canada", "کانادا", "Canada"], ["CF Montréal", "مونترال", 72, "Canada", "کانادا", "Canada"],
      ["Vancouver Whitecaps", "ونکوور وایت‌کپس", 73, "Canada", "کانادا", "Canada"], ["San Jose Earthquakes", "سن‌خوزه ارث‌کوئیکز", 71],
      ["Austin FC", "آستین اف‌سی", 72], ["FC Dallas", "اف‌سی دالاس", 72], ["Houston Dynamo", "هیوستون دینامو", 72],
      ["Colorado Rapids", "کلرادو رپیدز", 71],
    ],
  },
  {
    league: "Brasileirão", faLeague: "لیگ برزیل", country: "Brazil", faCountry: "برزیل", nat: "Brazil", capital: "Brasília",
    clubs: [
      ["Flamengo", "فلامینگو", 81], ["Palmeiras", "پالمیراس", 80], ["Corinthians", "کورینتیانس", 78],
      ["São Paulo", "سائوپائولو", 78], ["Santos", "سانتوس", 77], ["Fluminense", "فلومیننزه", 78],
      ["Botafogo", "بوتافوگو", 79], ["Vasco da Gama", "واسکو داگاما", 76], ["Grêmio", "گرمیو", 77],
      ["Internacional", "اینترناسیونال", 77], ["Atlético Mineiro", "اتلتیکو مینیرو", 78], ["Cruzeiro", "کروزیرو", 76],
      ["Athletico Paranaense", "اتلتیکو پارانائنزه", 74], ["Bahia", "باهیا", 74], ["Fortaleza", "فورتالزا", 75],
      ["RB Bragantino", "ردبول براگانتیو", 75], ["Sport Recife", "اسپورت رسیف", 72], ["Vitória", "ویتوریا", 71],
      ["Ceará", "سیارا", 71], ["Goiás", "گویاس", 71],
    ],
  },
  {
    league: "Argentine Primera", faLeague: "لیگ آرژانتین", country: "Argentina", faCountry: "آرژانتین", nat: "Argentina", capital: "Buenos Aires",
    clubs: [
      ["River Plate", "ریورپلاته", 80], ["Boca Juniors", "بوکاجونیورز", 80], ["Independiente", "ایندیپندینته", 76],
      ["Racing Club", "راسینگ کلاب", 77], ["San Lorenzo", "سن لورنزو", 75], ["Vélez Sarsfield", "ولز سارسفیلد", 75],
      ["Estudiantes", "استودیانتس", 75], ["Lanús", "لانوس", 73], ["Newell's Old Boys", "نیولز اولد بویز", 73],
      ["Rosario Central", "روزاریو سنترال", 74], ["Argentinos Juniors", "آرژانتینوس جونیورز", 73], ["Defensa y Justicia", "دفنسا ای خوستیسیا", 72],
      ["Banfield", "بانفیلد", 71], ["Talleres", "تالرز", 74], ["Belgrano", "بلگرانو", 71],
      ["Huracán", "هوراکان", 72], ["Gimnasia", "جیمناسیا", 71], ["Tigre", "تیگره", 71],
      ["Platense", "پلاتنسه", 70], ["Atlético Tucumán", "اتلتیکو توکومان", 70],
    ],
  },
  {
    league: "J1 League", faLeague: "جی‌لیگ ژاپن", country: "Japan", faCountry: "ژاپن", nat: "Japan", capital: "Tokyo",
    clubs: [
      ["Kashima Antlers", "کاشیما آنتلرز", 74], ["Urawa Red Diamonds", "اوراوا ردز", 75], ["Yokohama F. Marinos", "یوکوهاما مارینوس", 75],
      ["Kawasaki Frontale", "کاوازاکی فرونتاله", 75], ["Vissel Kobe", "ویسل کوبه", 76], ["Gamba Osaka", "گامبا اوساکا", 73],
      ["Cerezo Osaka", "سرزو اوساکا", 73], ["Nagoya Grampus", "ناگویا گرامپوس", 73], ["Sanfrecce Hiroshima", "سانفرسه هیروشیما", 74],
      ["FC Tokyo", "اف‌سی توکیو", 73], ["Kashiwa Reysol", "کاشیوا ریسول", 72], ["Shonan Bellmare", "شونان بلماره", 70],
      ["Avispa Fukuoka", "آویسپا فوکوئوکا", 70], ["Sagan Tosu", "ساگان توسو", 69], ["Albirex Niigata", "آلبیرکس نیگاتا", 70],
      ["Kyoto Sanga", "کیوتو سانگا", 70], ["Tokyo Verdy", "توکیو وردی", 70], ["Machida Zelvia", "ماشیدا زلویا", 72],
      ["Júbilo Iwata", "جوبیلو ایواتا", 70], ["Shimizu S-Pulse", "شیمیزو اس‌پالس", 71],
    ],
  },
  {
    league: "K League 1", faLeague: "کی‌لیگ کره جنوبی", country: "South Korea", faCountry: "کره جنوبی", nat: "SouthKorea", capital: "Seoul",
    clubs: [
      ["Ulsan HD", "اولسان اچ‌دی", 75], ["Jeonbuk Hyundai Motors", "جونبوک هیوندای موتورز", 75], ["FC Seoul", "اف‌سی سئول", 74],
      ["Pohang Steelers", "پوهانگ استیلرز", 74], ["Suwon FC", "سوون اف‌سی", 70], ["Suwon Samsung Bluewings", "سوون سامسونگ بلووینگز", 71],
      ["Incheon United", "اینچئون یونایتد", 70], ["Daejeon Hana Citizen", "دائجون هانا سیتی‌زن", 70], ["Gwangju FC", "گوانگجو اف‌سی", 70],
      ["Gangwon FC", "گانگ‌وون اف‌سی", 70], ["Daegu FC", "دائگو اف‌سی", 70], ["Jeju United", "ججو یونایتد", 69],
    ],
  },
  {
    league: "A-League", faLeague: "لیگ استرالیا", country: "Australia", faCountry: "استرالیا", nat: "Australia", capital: "Sydney",
    clubs: [
      ["Melbourne Victory", "ملبورن ویکتوری", 71], ["Melbourne City", "ملبورن سیتی", 72], ["Sydney FC", "سیدنی اف‌سی", 72],
      ["Western Sydney Wanderers", "وسترن سیدنی واندررز", 71], ["Central Coast Mariners", "سنترال کوست مارینرز", 72], ["Adelaide United", "آدلاید یونایتد", 70],
      ["Brisbane Roar", "بریزبن رور", 69], ["Perth Glory", "پرث گلوری", 69],
      ["Wellington Phoenix", "ولینگتون فونیکس", 70, "New Zealand", "نیوزیلند", "NewZealand"],
      ["Macarthur FC", "مک‌آرتور اف‌سی", 68],
      ["Auckland FC", "اوکلند اف‌سی", 70, "New Zealand", "نیوزیلند", "NewZealand"],
      ["Newcastle Jets", "نیوکاسل جتس", 68],
    ],
  },
  {
    league: "Belgian Pro League", faLeague: "لیگ بلژیک", country: "Belgium", faCountry: "بلژیک", nat: "Belgium", capital: "Brussels",
    clubs: [
      ["Anderlecht", "اندرلخت", 78], ["Club Brugge", "کلوب بروژ", 80], ["Gent", "خنت", 76],
      ["Genk", "خنک", 77], ["Royal Antwerp", "رویال آنتورپ", 76], ["Union Saint-Gilloise", "یونیون سن ژیلواز", 77],
      ["Standard Liège", "استاندارد لیژ", 74], ["Cercle Brugge", "سرکل بروژ", 72], ["Charleroi", "شارلروا", 72],
      ["Westerlo", "وسترلو", 70], ["Sint-Truiden", "سنت ترویدن", 70], ["OH Leuven", "اود هورلی لوون", 69],
      ["Mechelen", "مخلن", 70], ["Zulte Waregem", "زولته وارخم", 69], ["KV Kortrijk", "کورتریک", 68],
      ["Lommel SK", "لومل", 67], ["SK Beveren", "بیورِن", 68], ["La Louvière", "لا لوویر", 67],
    ],
  },
  {
    league: "Scottish Premiership", faLeague: "لیگ اسکاتلند", country: "Scotland", faCountry: "اسکاتلند", nat: "Scotland", capital: "Glasgow",
    clubs: [
      ["Celtic", "سلتیک", 79], ["Rangers", "رنجرز", 78], ["Aberdeen", "آبردین", 72],
      ["Heart of Midlothian", "هارتس", 73], ["Hibernian", "هیبرنین", 72], ["Motherwell", "مادرول", 70],
      ["Dundee United", "داندی یونایتد", 71], ["Dundee FC", "داندی", 69], ["Kilmarnock", "کیلمارنوک", 70],
      ["St Mirren", "سنت میرن", 69], ["St Johnstone", "سنت جانستون", 68], ["Falkirk", "فالکیرک", 68],
    ],
  },
  {
    league: "Russian Premier League", faLeague: "لیگ روسیه", country: "Russia", faCountry: "روسیه", nat: "Russia", capital: "Moscow",
    clubs: [
      ["Zenit", "زنیت سن‌پترزبورگ", 79], ["Spartak Moscow", "اسپارتاک مسکو", 77], ["CSKA Moscow", "زسکا مسکو", 77],
      ["Lokomotiv Moscow", "لوکوموتیو مسکو", 76], ["Dynamo Moscow", "دینامو مسکو", 75], ["Krasnodar", "کراسنودار", 76],
      ["Rostov", "روستوف", 73], ["Rubin Kazan", "روبین کازان", 72], ["Akhmat Grozny", "اخمت گروزنی", 71],
      ["Krylia Sovetov", "کریلیا سووتوف", 70], ["Orenburg", "اورنبورگ", 69], ["Baltika", "بالتیکا", 69],
      ["Akron Tolyatti", "آکرون تولیاتی", 68], ["Dynamo Makhachkala", "دینامو ماخاچ‌قلعه", 68], ["Rodina Moscow", "رودینا مسکو", 67],
      ["Fakel Voronezh", "فاکل ورونژ", 68],
    ],
  },
  {
    league: "Ukrainian Premier League", faLeague: "لیگ اوکراین", country: "Ukraine", faCountry: "اوکراین", nat: "Ukraine", capital: "Kyiv",
    clubs: [
      ["Dynamo Kyiv", "دینامو کی‌یف", 75], ["Shakhtar Donetsk", "شاختار دونتسک", 77], ["Dnipro-1", "دنیپرو-۱", 70],
      ["Zorya Luhansk", "زوریا لوهانسک", 71], ["Olimpik Donetsk", "المپیک دونتسک", 68], ["Metalist 1925", "متالیست ۱۹۲۵", 69],
      ["Kryvbas", "کریفباس", 70], ["Polissya Zhytomyr", "پولیسیا ژیتومیر", 69], ["Kolos Kovalivka", "کولوس کووالیوکا", 68],
      ["Veres Rivne", "ورس ریونه", 67], ["Rukh Lviv", "روخ لوویو", 68], ["Karpaty Lviv", "کارپاتی لوویو", 68],
      ["Chornomorets Odesa", "چورنومورتس اودسا", 69], ["Obolon Kyiv", "ابولون کی‌یف", 67], ["Epitsentr", "اپی‌سنتر", 66],
    ],
  },
  {
    league: "Super League Greece", faLeague: "سوپرلیگ یونان", country: "Greece", faCountry: "یونان", nat: "Greece", capital: "Athens",
    clubs: [
      ["Olympiacos", "المپیاکوس", 78], ["Panathinaikos", "پاناتینایکوس", 77], ["AEK Athens", "آ.ا.ک آتن", 77],
      ["PAOK", "پائوک", 77], ["Aris", "آریس", 73], ["Asteras Tripolis", "آستراس تریپولی", 70],
      ["Atromitos", "آترومیتوس", 70], ["OFI Crete", "اوفی کرت", 70], ["Panetolikos", "پانتولیکوس", 68],
      ["Volos", "ولوس", 68], ["Lamia", "لامیا", 67], ["Levadiakos", "لِوادیاکوس", 67],
      ["Kifisia", "کیفیسیاس", 66], ["Kalamata", "کالاماتا", 66],
    ],
  },
  {
    league: "Austrian Bundesliga", faLeague: "بوندس‌لیگا اتریش", country: "Austria", faCountry: "اتریش", nat: "Austria", capital: "Vienna",
    clubs: [
      ["Red Bull Salzburg", "ردبول سالزبورگ", 77], ["Sturm Graz", "اشتورم گراتس", 75], ["Austria Wien", "آستریا وین", 74],
      ["Rapid Wien", "راپید وین", 74], ["LASK", "لاسک لینتس", 73], ["Wolfsberger AC", "ولفسبرگر", 72],
      ["SCR Altach", "آلتاش", 69], ["TSV Hartberg", "هارتبرگ", 70], ["Blau-Weiß Linz", "بلائو وایت لینتس", 68],
      ["Grazer AK", "گرازر آ.ک", 68], ["SV Ried", "رید", 68],
    ],
  },
  {
    league: "Swiss Super League", faLeague: "سوپرلیگ سوئیس", country: "Switzerland", faCountry: "سوئیس", nat: "Switzerland", capital: "Bern",
    clubs: [
      ["Basel", "بازل", 76], ["Young Boys", "یانگ بویز", 76], ["Servette", "سروت", 74],
      ["FC Zürich", "زوریخ", 74], ["Grasshoppers", "گراس‌هاپر", 73], ["Lausanne-Sport", "لوزان اسپورت", 71],
      ["Lugano", "لوگانو", 72], ["St. Gallen", "سنت گالن", 72], ["Luzern", "لوتسرن", 71],
      ["Sion", "سیون", 70], ["Winterthur", "وینترتور", 68], ["Thun", "تون", 68],
    ],
  },
  {
    league: "Danish Superliga", faLeague: "سوپرلیگ دانمارک", country: "Denmark", faCountry: "دانمارک", nat: "Denmark", capital: "Copenhagen",
    clubs: [
      ["FC Copenhagen", "کپنهاگن", 76], ["Midtjylland", "میتیولن", 75], ["Brøndby", "بروندبی", 74],
      ["Nordsjælland", "نوردشیلند", 73], ["AGF Aarhus", "آرهوس", 72], ["Randers", "راندرز", 71],
      ["Silkeborg", "سیلکبورگ", 71], ["OB", "اودنسه", 70], ["Vejle", "وایله", 69],
      ["Viborg", "ویبورگ", 70], ["Aalborg", "آلبورگ", 69], ["Sønderjyske", "سوندریوسکه", 68],
    ],
  },
  {
    league: "Czech First League", faLeague: "لیگ چک", country: "Czechia", faCountry: "چک", nat: "Czechia", capital: "Prague",
    clubs: [
      ["Slavia Prague", "اسلاویا پراگ", 75], ["Sparta Prague", "اسپارتا پراگ", 75], ["Viktoria Plzeň", "ویکتوریا پلژن", 73],
      ["Baník Ostrava", "بانیک استراوا", 71], ["Slovan Liberec", "اسلووان لیبرتس", 70], ["Sigma Olomouc", "سیگما اولوموتس", 70],
      ["Jablonec", "یابلونتس", 69], ["Mladá Boleslav", "ملادا بولسلاو", 69], ["Bohemians 1905", "بوهمیانس ۱۹۰۵", 68],
      ["Hradec Králové", "هراچتس کرالووه", 68], ["Slovácko", "اسلوواتسکو", 68], ["Teplice", "تپلیسه", 67],
      ["Pardubice", "پاردوبیتسه", 67], ["Zlín", "زلین", 67], ["Brno", "برنو", 66],
      ["Artis Brno", "آرتیس برنو", 65],
    ],
  },
  {
    league: "Ekstraklasa", faLeague: "لیگ لهستان", country: "Poland", faCountry: "لهستان", nat: "Poland", capital: "Warsaw",
    clubs: [
      ["Lech Poznań", "لخ پوزنان", 74], ["Legia Warsaw", "لژیا ورشو", 74], ["Raków Częstochowa", "راکو چستوخووا", 73],
      ["Jagiellonia Białystok", "یاگیلونیا", 72], ["Pogoń Szczecin", "پوگون شچچین", 71], ["Widzew Łódź", "ویدزف لودز", 70],
      ["Górnik Zabrze", "گورنیک زابژه", 71], ["Lechia Gdańsk", "لخیا گدانسک", 70], ["Cracovia", "کراکوویا", 70],
      ["Wisła Płock", "ویسوا پلوک", 69], ["Zagłębie Lubin", "زاگلبیه لوبین", 69], ["Piast Gliwice", "پییاست گلیویتسه", 69],
      ["Radomiak Radom", "رادومیاک رادوم", 68], ["Korona Kielce", "کورونا کیلچه", 68], ["Motor Lublin", "موتور لوبلین", 67],
      ["Arka Gdynia", "آركا گدنیا", 68], ["Bruk-Bet Termalica", "برک‌بت ترمالیکا", 67],
    ],
  },
  {
    league: "Croatian HNL", faLeague: "لیگ کرواسی", country: "Croatia", faCountry: "کرواسی", nat: "Croatia", capital: "Zagreb",
    clubs: [
      ["Dinamo Zagreb", "دینامو زاگرب", 76], ["Hajduk Split", "هایدوک اسپلیت", 74], ["Rijeka", "رییکا", 73],
      ["Osijek", "اوسیک", 71], ["Lokomotiva Zagreb", "لوکوموتیو زاگرب", 70], ["Gorica", "گوریتسا", 69],
      ["Slaven Belupo", "اسلاون بلوپو", 68], ["Istra 1961", "ایسترا ۱۹۶۱", 68], ["Varaždin", "واراژدین", 68],
      ["Vukovar 1991", "وُکووار ۱۹۹۱", 66], ["Rudeš", "رودش", 65],
    ],
  },
  {
    league: "Serbian SuperLiga", faLeague: "لیگ صربستان", country: "Serbia", faCountry: "صربستان", nat: "Serbia", capital: "Belgrade",
    clubs: [
      ["Red Star Belgrade", "ستاره سرخ بلگراد", 76], ["Partizan Belgrade", "پارتیزان بلگراد", 74], ["Vojvodina", "وویوودینا", 71],
      ["Čukarički", "چوکاریچکی", 70], ["Novi Pazar", "نووی پازار", 68], ["Radnički Niš", "رادنیکی نیش", 68],
      ["Radnički 1923", "رادنیکی ۱۹۲۳", 68], ["Mladost Lučani", "ملادوست لوچانی", 67], ["OFK Beograd", "او‌اف‌کا بلگراد", 68],
      ["IMT", "ای‌ام‌تی", 67], ["Radnik Surdulica", "رادنیک", 66], ["Železničar Pančevo", "ژلزنیکار پانچوو", 66],
      ["Zemun", "زمون", 66], ["Mačva Šabac", "ماچوا شاباتس", 65],
    ],
  },
  {
    league: "Egyptian Premier League", faLeague: "لیگ مصر", country: "Egypt", faCountry: "مصر", nat: "Egypt", capital: "Cairo",
    clubs: [
      ["Al Ahly", "الاهلی", 75], ["Zamalek", "زمالک", 74], ["Pyramids FC", "پیرامیدز", 73],
      ["Ismaily", "اسماعیلی", 71], ["Al Ittihad Alexandria", "الاتحاد اسکندریه", 70], ["Al Masry", "المصری", 71],
      ["Modern Sport", "مودرن اسپورت", 69], ["Smouha", "سموحه", 69], ["ENPPI", "انبی", 69],
      ["Al Mokawloon", "المقاولون العرب", 68], ["Tala'ea El Gaish", "طلائع الجیش", 68], ["National Bank of Egypt", "بانک الاهلی", 68],
      ["ZED FC", "زد اف‌سی", 69], ["Pharco", "فارکو", 68], ["Ghazl El Mahalla", "غزل المحله", 67],
      ["El Gouna", "الجونه", 67], ["Petrojet", "بتروجت", 67], ["Wadi Degla", "وادی دجله", 66],
    ],
  },
  {
    league: "South African Premiership", faLeague: "لیگ آفریقای جنوبی", country: "South Africa", faCountry: "آفریقای جنوبی", nat: "SouthAfrica", capital: "Johannesburg",
    clubs: [
      ["Mamelodi Sundowns", "مامیلودی سانداونز", 74], ["Orlando Pirates", "اورلاندو پایرتس", 73], ["Kaizer Chiefs", "کایزر چیفس", 73],
      ["SuperSport United", "سوپراسپورت یونایتد", 70], ["AmaZulu", "آمازولو", 69], ["Stellenbosch", "استلنبوش", 70],
      ["Sekhukhune United", "سکندز یونایتد", 68], ["Royal AM", "رویال ای‌ام", 67], ["Cape Town City", "کیپ تاون سیتی", 68],
      ["Richards Bay", "ریچاردز بی", 67], ["Golden Arrows", "گلدن اروز", 67], ["Chippa United", "چیپا یونایتد", 66],
      ["Polokwane City", "پولکووانه سیتی", 67], ["Magesi", "مگسی", 65], ["Maritzburg United", "ماریتزبورگ یونایتد", 66],
      ["Moroka Swallows", "مورکا سواوالو", 66],
    ],
  },
  {
    league: "UAE Pro League", faLeague: "لیگ امارات", country: "UAE", faCountry: "امارات", nat: "UAE", capital: "Abu Dhabi",
    clubs: [
      ["Al Ain", "العین", 75], ["Shabab Al Ahli", "شباب الاهلی", 74], ["Al Wasl", "الوصل", 73],
      ["Al Jazira", "الجزیره", 73], ["Sharjah FC", "الشارجه", 73], ["Al Wahda", "الوحده", 72],
      ["Al Nasr", "النصر", 72], ["Ajman", "عجمان", 69], ["Baniyas", "بنی یاس", 69],
      ["Khor Fakkan", "خورفکان", 68], ["Kalba", "اتحاد کلبا", 68], ["Al Bataeh", "البطائح", 67],
      ["Dibba Al Fujairah", "دبا الفجیره", 67], ["Al Dhafra", "الظفره", 67],
    ],
  },
];

// Aliases to merge with existing 25 clubs (key: normalized new-list name)
export const CLUB_ALIASES: Record<string, string> = {
  "psg": "Paris Saint-Germain",
  "inter milan": "Inter",
};

export function normName(n: string): string {
  return n.toLowerCase().trim().replace(/\s+/g, " ");
}

export function resolveName(n: string): string {
  return CLUB_ALIASES[normName(n)] ?? n;
}

// Curated metadata for famous clubs: short, city, stadium, capacity, colors, balance(M€), fans
export type ClubMeta = { short?: string; city?: string; stadium?: string; cap?: number; c1?: string; c2?: string; balM?: number; fans?: number };
export const CLUB_META: Record<string, ClubMeta> = {
  "Tottenham Hotspur": { short: "TOT", city: "London", stadium: "Tottenham Hotspur Stadium", cap: 62850, c1: "#132257", c2: "#0a0f2e", balM: 200, fans: 25000000 },
  "Newcastle United": { short: "NEW", city: "Newcastle", stadium: "St James' Park", cap: 52305, c1: "#e5e5e5", c2: "#111111", balM: 190, fans: 14000000 },
  "Aston Villa": { short: "AVL", city: "Birmingham", stadium: "Villa Park", cap: 42657, c1: "#670e36", c2: "#1a1a2e", balM: 150, fans: 12000000 },
  "West Ham United": { short: "WHU", city: "London", stadium: "London Stadium", cap: 62500, c1: "#7a263a", c2: "#3d0a06", balM: 130, fans: 9000000 },
  "Everton": { short: "EVE", city: "Liverpool", stadium: "Hill Dickinson Stadium", cap: 52888, c1: "#003399", c2: "#001a4d", balM: 90, fans: 8000000 },
  "Brighton": { short: "BHA", city: "Brighton", stadium: "Amex Stadium", cap: 31800, c1: "#0057b8", c2: "#0a0a2e", balM: 110, fans: 4000000 },
  "Nottingham Forest": { short: "NFO", city: "Nottingham", stadium: "City Ground", cap: 30445, c1: "#dd0000", c2: "#5c0a0a", balM: 100, fans: 5000000 },
  "Valencia": { short: "VAL", city: "Valencia", stadium: "Mestalla", cap: 49430, c1: "#f5a800", c2: "#1a1a1a", balM: 80, fans: 7000000 },
  "Villarreal": { short: "VIL", city: "Villarreal", stadium: "Estadio de la Cerámica", cap: 23500, c1: "#ffe667", c2: "#1a4d8f", balM: 110, fans: 3000000 },
  "Real Sociedad": { short: "RSO", city: "San Sebastián", stadium: "Reale Arena", cap: 40000, c1: "#0067b1", c2: "#0a0a2e", balM: 100, fans: 3000000 },
  "Athletic Bilbao": { short: "ATH", city: "Bilbao", stadium: "San Mamés", cap: 53289, c1: "#ee2523", c2: "#1a1a1a", balM: 110, fans: 5000000 },
  "Real Betis": { short: "BET", city: "Seville", stadium: "Benito Villamarín", cap: 60721, c1: "#00954c", c2: "#0a3d24", balM: 95, fans: 4000000 },
  "RB Leipzig": { short: "RBL", city: "Leipzig", stadium: "Red Bull Arena", cap: 47069, c1: "#dd0741", c2: "#0a0a2e", balM: 130, fans: 3000000 },
  "VfB Stuttgart": { short: "VFB", city: "Stuttgart", stadium: "MHPArena", cap: 60449, c1: "#e32219", c2: "#5c0a0a", balM: 100, fans: 4000000 },
  "Eintracht Frankfurt": { short: "SGE", city: "Frankfurt", stadium: "Deutsche Bank Park", cap: 58500, c1: "#e1000f", c2: "#1a1a1a", balM: 110, fans: 5000000 },
  "Lazio": { short: "LAZ", city: "Rome", stadium: "Stadio Olimpico", cap: 70634, c1: "#87d8f7", c2: "#0b2a5e", balM: 110, fans: 8000000 },
  "Atalanta": { short: "ATA", city: "Bergamo", stadium: "Gewiss Stadium", cap: 24950, c1: "#1e71b8", c2: "#0a0a0a", balM: 120, fans: 4000000 },
  "Fiorentina": { short: "FIO", city: "Florence", stadium: "Artemio Franchi", cap: 43147, c1: "#582c83", c2: "#2c0a4d", balM: 100, fans: 4000000 },
  "Monaco": { short: "ASM", city: "Monaco", stadium: "Stade Louis II", cap: 18523, c1: "#e63312", c2: "#0a0a2e", balM: 120, fans: 3000000 },
  "Lille": { short: "LOSC", city: "Lille", stadium: "Pierre-Mauroy", cap: 50083, c1: "#e01e13", c2: "#0b1e3b", balM: 100, fans: 3000000 },
  "PSV": { short: "PSV", city: "Eindhoven", stadium: "Philips Stadion", cap: 36700, c1: "#ed1c24", c2: "#0a0a2e", balM: 110, fans: 5000000 },
  "Feyenoord": { short: "FEY", city: "Rotterdam", stadium: "De Kuip", cap: 51117, c1: "#cc0000", c2: "#1a1a1a", balM: 100, fans: 5000000 },
  "Sporting CP": { short: "SCP", city: "Lisbon", stadium: "José Alvalade", cap: 50495, c1: "#008057", c2: "#0a0a0a", balM: 110, fans: 6000000 },
  "Braga": { short: "BRA", city: "Braga", stadium: "Estádio Municipal", cap: 30286, c1: "#e30613", c2: "#5c0a0a", balM: 60, fans: 1500000 },
  "Fenerbahçe": { short: "FEN", city: "Istanbul", stadium: "Şükrü Saracoğlu", cap: 47834, c1: "#ffed00", c2: "#0b1e3b", balM: 110, fans: 12000000 },
  "Beşiktaş": { short: "BJK", city: "Istanbul", stadium: "Tüpraş Stadyumu", cap: 42445, c1: "#e5e5e5", c2: "#111111", balM: 90, fans: 10000000 },
  "Trabzonspor": { short: "TRA", city: "Trabzon", stadium: "Şenol Güneş Stadium", cap: 43647, c1: "#80bce8", c2: "#5c0a18", balM: 60, fans: 4000000 },
  "Al Hilal": { short: "HIL", city: "Riyadh", stadium: "Kingdom Arena", cap: 26000, c1: "#0066b3", c2: "#0a0a2e", balM: 200, fans: 15000000 },
  "Al Nassr": { short: "NSR", city: "Riyadh", stadium: "Al-Awwal Park", cap: 25000, c1: "#f5c518", c2: "#0b2a5e", balM: 200, fans: 18000000 },
  "Al Ittihad": { short: "ITI", city: "Jeddah", stadium: "Al-Inma Stadium", cap: 62345, c1: "#ffcc00", c2: "#1a1a1a", balM: 170, fans: 12000000 },
  "Al Ahli": { short: "AHL", city: "Jeddah", stadium: "Al-Inma Stadium", cap: 62345, c1: "#009639", c2: "#0a3d24", balM: 150, fans: 8000000 },
  "Inter Miami": { short: "MIA", city: "Miami", stadium: "Chase Stadium", cap: 21550, c1: "#f7b5cd", c2: "#1a1a1a", balM: 120, fans: 20000000 },
  "LAFC": { short: "LAFC", city: "Los Angeles", stadium: "BMO Stadium", cap: 22000, c1: "#1a1a1a", c2: "#c39e6d", balM: 60, fans: 2000000 },
  "Flamengo": { short: "FLA", city: "Rio de Janeiro", stadium: "Maracanã", cap: 78839, c1: "#d00027", c2: "#1a1a1a", balM: 100, fans: 40000000 },
  "Corinthians": { short: "COR", city: "São Paulo", stadium: "Neo Química Arena", cap: 49205, c1: "#e5e5e5", c2: "#111111", balM: 80, fans: 30000000 },
  "São Paulo": { short: "SAO", city: "São Paulo", stadium: "Morumbi", cap: 66795, c1: "#e30613", c2: "#1a1a1a", balM: 70, fans: 20000000 },
  "River Plate": { short: "RIV", city: "Buenos Aires", stadium: "El Monumental", cap: 84567, c1: "#e5e5e5", c2: "#8b0000", balM: 80, fans: 25000000 },
  "Boca Juniors": { short: "BOC", city: "Buenos Aires", stadium: "La Bombonera", cap: 57400, c1: "#003da5", c2: "#f5c518", balM: 80, fans: 25000000 },
  "Celtic": { short: "CEL", city: "Glasgow", stadium: "Celtic Park", cap: 60832, c1: "#018749", c2: "#0a3d24", balM: 80, fans: 9000000 },
  "Rangers": { short: "RAN", city: "Glasgow", stadium: "Ibrox", cap: 50817, c1: "#005eb8", c2: "#0b1e3b", balM: 75, fans: 8000000 },
  "Club Brugge": { short: "BRU", city: "Bruges", stadium: "Jan Breydel Stadium", cap: 29062, c1: "#0066b3", c2: "#0a0a0a", balM: 80, fans: 2000000 },
  "Anderlecht": { short: "AND", city: "Brussels", stadium: "Lotto Park", cap: 22500, c1: "#5b2d86", c2: "#2c0a4d", balM: 60, fans: 2000000 },
  "Zenit": { short: "ZEN", city: "Saint Petersburg", stadium: "Gazprom Arena", cap: 64468, c1: "#0b4ea2", c2: "#0a0a2e", balM: 100, fans: 5000000 },
  "Shakhtar Donetsk": { short: "SHK", city: "Donetsk", stadium: "Donbas Arena", cap: 52518, c1: "#f26522", c2: "#1a1a1a", balM: 70, fans: 3000000 },
  "Olympiacos": { short: "OLY", city: "Piraeus", stadium: "Karaiskakis", cap: 33296, c1: "#e30613", c2: "#5c0a0a", balM: 70, fans: 4000000 },
  "Panathinaikos": { short: "PAO", city: "Athens", stadium: "Olympic Stadium", cap: 69618, c1: "#018749", c2: "#0a3d24", balM: 60, fans: 3000000 },
  "Red Bull Salzburg": { short: "RBS", city: "Salzburg", stadium: "Red Bull Arena", cap: 30450, c1: "#dd0741", c2: "#0a0a2e", balM: 90, fans: 1500000 },
  "FC Copenhagen": { short: "FCK", city: "Copenhagen", stadium: "Parken", cap: 38065, c1: "#1a3a6b", c2: "#0a0f2e", balM: 60, fans: 1500000 },
  "Dinamo Zagreb": { short: "DIN", city: "Zagreb", stadium: "Maksimir", cap: 35123, c1: "#1a3a8f", c2: "#0a0f2e", balM: 60, fans: 2000000 },
  "Red Star Belgrade": { short: "RSB", city: "Belgrade", stadium: "Rajko Mitić Stadium", cap: 53000, c1: "#e30613", c2: "#5c0a0a", balM: 55, fans: 3000000 },
  "Partizan Belgrade": { short: "PAR", city: "Belgrade", stadium: "Partizan Stadium", cap: 32710, c1: "#1a1a1a", c2: "#e5e5e5", balM: 45, fans: 2000000 },
  "Al Ain": { short: "AIN", city: "Al Ain", stadium: "Hazza bin Zayed", cap: 25965, c1: "#5b2d86", c2: "#2c0a4d", balM: 60, fans: 2000000 },
  "Zamalek": { short: "ZAM", city: "Cairo", stadium: "Cairo International", cap: 75000, c1: "#e5e5e5", c2: "#8b0000", balM: 40, fans: 15000000 },
  "Mamelodi Sundowns": { short: "SUN", city: "Pretoria", stadium: "Loftus Versfeld", cap: 51762, c1: "#ffcc00", c2: "#1a5c2e", balM: 40, fans: 5000000 },
  "Vissel Kobe": { short: "VIS", city: "Kobe", stadium: "Noevir Stadium", cap: 30132, c1: "#a6192e", c2: "#3d0a06", balM: 45, fans: 1500000 },
  "Urawa Red Diamonds": { short: "URA", city: "Saitama", stadium: "Saitama Stadium", cap: 63700, c1: "#e60012", c2: "#5c0a0a", balM: 45, fans: 2000000 },
};

// ---- Real star squads for famous new clubs (11 each; +5 placeholders for bench) ----
export const STAR_SQUADS: Record<string, PlayerSeed[]> = {
  "Al Hilal": [
    ["Yassine Bounou", 33, "Morocco", "GK", 84, 37],
    ["Kalidou Koulibaly", 33, "Senegal", "CB", 84, 3],
    ["Rúben Neves", 27, "Portugal", "CDM", 84, 8],
    ["Sergej Milinković-Savić", 29, "Serbia", "CM", 84, 22],
    ["Aleksandar Mitrović", 30, "Serbia", "ST", 84, 9],
    ["Malcom", 27, "Brazil", "RW", 82, 77],
    ["João Cancelo", 30, "Portugal", "RB", 82, 20],
    ["Salem Al-Dawsari", 33, "SaudiArabia", "LW", 78, 10],
    ["Mohamed Kanno", 30, "SaudiArabia", "CM", 76, 28],
    ["Ali Al-Bulayhi", 35, "SaudiArabia", "CB", 76, 5],
    ["Mohammed Al-Owais", 33, "SaudiArabia", "GK", 74, 21],
  ],
  "Al Nassr": [
    ["Cristiano Ronaldo", 39, "Portugal", "ST", 88, 7],
    ["Sadio Mané", 32, "Senegal", "LW", 82, 10],
    ["Marcelo Brozović", 32, "Croatia", "CM", 82, 77],
    ["Otávio", 29, "Portugal", "CM", 82, 25],
    ["Aymeric Laporte", 30, "Spain", "CB", 82, 27],
    ["Anderson Talisca", 30, "Brazil", "CAM", 81, 94],
    ["Mohamed Simakan", 24, "France", "CB", 80, 4],
    ["Bento", 25, "Brazil", "GK", 80, 24],
    ["Abdullah Al-Khaibari", 28, "SaudiArabia", "CDM", 75, 17],
    ["Sultan Al-Ghannam", 30, "SaudiArabia", "RB", 74, 2],
    ["Ali Lajami", 28, "SaudiArabia", "CB", 73, 5],
  ],
  "Al Ittihad": [
    ["Karim Benzema", 37, "France", "ST", 86, 9],
    ["N'Golo Kanté", 33, "France", "CDM", 83, 7],
    ["Moussa Diaby", 25, "France", "RW", 82, 19],
    ["Fabinho", 31, "Brazil", "CDM", 81, 8],
    ["Predrag Rajković", 29, "Serbia", "GK", 80, 1],
    ["Steven Bergwijn", 27, "Netherlands", "LW", 79, 34],
    ["Danilo Pereira", 33, "Portugal", "CB", 79, 2],
    ["Houssem Aouar", 26, "Algeria", "CM", 78, 10],
    ["Abdullah Al-Mayouf", 37, "SaudiArabia", "GK", 74, 21],
    ["Muhannad Al-Shanqeeti", 25, "SaudiArabia", "RB", 73, 13],
    ["Saad Al-Mousa", 22, "SaudiArabia", "CB", 72, 4],
  ],
  "Al Ahli": [
    ["Riyad Mahrez", 33, "Algeria", "RW", 83, 7],
    ["Ivan Toney", 28, "England", "ST", 82, 99],
    ["Franck Kessié", 28, "IvoryCoast", "CM", 81, 79],
    ["Édouard Mendy", 32, "Senegal", "GK", 80, 16],
    ["Roger Ibañez", 26, "Brazil", "CB", 79, 3],
    ["Allan Saint-Maximin", 27, "France", "LW", 79, 97],
    ["Merih Demiral", 26, "Turkey", "CB", 78, 28],
    ["Gabri Veiga", 22, "Spain", "CAM", 78, 24],
    ["Mohammed Al-Majhad", 22, "SaudiArabia", "CM", 73, 8],
    ["Ali Majrashi", 25, "SaudiArabia", "RB", 72, 2],
    ["Abdulrahman Al-Sanbi", 23, "SaudiArabia", "GK", 70, 1],
  ],
  "Inter Miami": [
    ["Lionel Messi", 37, "Argentina", "RW", 90, 10],
    ["Rodrigo De Paul", 30, "Argentina", "CM", 83, 7],
    ["Luis Suárez", 37, "Uruguay", "ST", 83, 9],
    ["Sergio Busquets", 36, "Spain", "CDM", 81, 5],
    ["Jordi Alba", 35, "Spain", "LB", 81, 18],
    ["Tadeo Allende", 25, "Argentina", "RW", 74, 21],
    ["Federico Redondo", 21, "Argentina", "CM", 73, 55],
    ["Drake Callender", 27, "USA", "GK", 72, 1],
    ["Tomás Avilés", 20, "Argentina", "CB", 72, 6],
    ["Benjamin Cremaschi", 19, "USA", "CM", 70, 30],
    ["Ian Fray", 22, "USA", "RB", 70, 27],
  ],
  "Sporting CP": [
    ["Viktor Gyökeres", 26, "Sweden", "ST", 87, 9],
    ["Pedro Gonçalves", 26, "Portugal", "CAM", 82, 8],
    ["Francisco Trincão", 25, "Portugal", "RW", 81, 17],
    ["Morten Hjulmand", 25, "Denmark", "CDM", 81, 42],
    ["Gonçalo Inácio", 23, "Portugal", "CB", 81, 25],
    ["Ousmane Diomande", 21, "IvoryCoast", "CB", 79, 26],
    ["Hidemasa Morita", 29, "Japan", "CM", 79, 5],
    ["Rui Silva", 30, "Portugal", "GK", 78, 1],
    ["Matheus Reis", 29, "Brazil", "LB", 76, 2],
    ["Ricardo Esgaio", 31, "Portugal", "RB", 75, 47],
    ["Geovany Quenda", 17, "Portugal", "RW", 74, 57],
  ],
  "Braga": [
    ["Ricardo Horta", 30, "Portugal", "LW", 80, 21],
    ["Bruma", 30, "Portugal", "RW", 78, 7],
    ["João Moutinho", 38, "Portugal", "CM", 78, 8],
    ["Roberto Fernández", 22, "Spain", "ST", 76, 9],
    ["André Horta", 28, "Portugal", "CM", 76, 6],
    ["Sikou Niakaté", 25, "Mali", "CB", 76, 4],
    ["Matheus", 32, "Brazil", "GK", 77, 1],
    ["Paulo Oliveira", 32, "Portugal", "CB", 75, 15],
    ["Víctor Gómez", 24, "Spain", "RB", 74, 2],
    ["Cristian Borja", 31, "Colombia", "LB", 74, 26],
    ["Ismaël Gharbi", 20, "Spain", "CAM", 72, 20],
  ],
  "Fenerbahçe": [
    ["Edin Džeko", 38, "Bosnia", "ST", 81, 9],
    ["Dušan Tadić", 36, "Serbia", "CAM", 81, 10],
    ["Fred", 31, "Brazil", "CM", 81, 13],
    ["Dominik Livaković", 29, "Croatia", "GK", 80, 40],
    ["Sofyan Amrabat", 28, "Morocco", "CDM", 79, 34],
    ["Çağlar Söyüncü", 28, "Turkey", "CB", 78, 4],
    ["Sebastian Szymański", 25, "Poland", "CAM", 78, 53],
    ["Alexander Djiku", 30, "Ghana", "CB", 77, 6],
    ["İrfan Can Kahveci", 29, "Turkey", "RW", 77, 17],
    ["Bright Osayi-Samuel", 27, "Nigeria", "RB", 76, 21],
    ["Jayden Oosterwolde", 23, "Netherlands", "LB", 74, 24],
  ],
  "Beşiktaş": [
    ["Ciro Immobile", 34, "Italy", "ST", 81, 17],
    ["Rafa Silva", 31, "Portugal", "CAM", 81, 27],
    ["Gedson Fernandes", 25, "Portugal", "CM", 78, 83],
    ["Gabriel Paulista", 34, "Brazil", "CB", 78, 3],
    ["Mert Günok", 35, "Turkey", "GK", 77, 34],
    ["Felix Uduokhai", 27, "Germany", "CB", 76, 14],
    ["Al-Musrati", 28, "Libya", "CDM", 76, 28],
    ["Arthur Masuaku", 31, "DR Congo", "LB", 75, 26],
    ["Jonas Svensson", 31, "Norway", "RB", 74, 2],
    ["Ernest Muçi", 23, "Albania", "LW", 74, 23],
    ["Semih Kılıçsoy", 19, "Turkey", "ST", 73, 9],
  ],
  "Trabzonspor": [
    ["Stefan Savić", 33, "Montenegro", "CB", 78, 15],
    ["Uğurcan Çakır", 28, "Turkey", "GK", 78, 1],
    ["Paul Onuachu", 30, "Nigeria", "ST", 77, 9],
    ["Edin Višća", 34, "Bosnia", "RW", 76, 7],
    ["Okay Yokuşlu", 30, "Turkey", "CDM", 75, 5],
    ["Anthony Nwakaeme", 35, "Nigeria", "LW", 75, 8],
    ["John Lundstram", 30, "England", "CM", 74, 4],
    ["Eren Elmalı", 24, "Turkey", "LB", 74, 18],
    ["Arseniy Batagov", 22, "Ukraine", "CB", 73, 44],
    ["Pedro Malheiro", 23, "Portugal", "RB", 73, 2],
    ["Denis Drăguș", 25, "Romania", "ST", 73, 11],
  ],
  "PSV": [
    ["Luuk de Jong", 34, "Netherlands", "ST", 82, 9],
    ["Joey Veerman", 26, "Netherlands", "CM", 81, 23],
    ["Johan Bakayoko", 21, "Belgium", "RW", 80, 11],
    ["Jerdy Schouten", 27, "Netherlands", "CDM", 80, 22],
    ["Olivier Boscagli", 27, "France", "CB", 79, 18],
    ["Noa Lang", 25, "Netherlands", "LW", 79, 10],
    ["Walter Benítez", 31, "Argentina", "GK", 79, 1],
    ["Sergiño Dest", 24, "USA", "RB", 78, 2],
    ["Ismael Saibari", 23, "Morocco", "CAM", 78, 7],
    ["Ryan Flamingo", 22, "Netherlands", "CB", 77, 5],
    ["Matteo Dams", 20, "Netherlands", "LB", 73, 39],
  ],
  "Feyenoord": [
    ["Dávid Hancko", 27, "Slovakia", "CB", 80, 33],
    ["Igor Paixão", 24, "Brazil", "LW", 79, 14],
    ["Justin Bijlow", 26, "Netherlands", "GK", 78, 1],
    ["Quinten Timber", 23, "Netherlands", "CM", 78, 8],
    ["Calvin Stengs", 26, "Netherlands", "CAM", 77, 10],
    ["Gernot Trauner", 32, "Austria", "CB", 77, 18],
    ["Ayase Ueda", 26, "Japan", "ST", 77, 9],
    ["Hwang In-beom", 28, "SouthKorea", "CM", 76, 4],
    ["Anis Hadj Moussa", 22, "Algeria", "RW", 76, 23],
    ["Jordan Lotomba", 26, "Switzerland", "RB", 75, 34],
    ["Hugo Bueno", 22, "Spain", "LB", 75, 16],
  ],
  "Celtic": [
    ["Kasper Schmeichel", 38, "Denmark", "GK", 78, 1],
    ["Jota", 25, "Portugal", "LW", 77, 7],
    ["Cameron Carter-Vickers", 27, "USA", "CB", 77, 20],
    ["Callum McGregor", 31, "Scotland", "CDM", 77, 42],
    ["Nicolas Kühn", 24, "Germany", "RW", 76, 10],
    ["Reo Hatate", 27, "Japan", "CM", 76, 41],
    ["Arne Engels", 21, "Belgium", "CM", 75, 27],
    ["Auston Trusty", 26, "USA", "CB", 74, 5],
    ["Adam Idah", 23, "Ireland", "ST", 74, 9],
    ["Alistair Johnston", 26, "Canada", "RB", 74, 2],
    ["Greg Taylor", 27, "Scotland", "LB", 73, 3],
  ],
  "Rangers": [
    ["Jack Butland", 31, "England", "GK", 77, 1],
    ["James Tavernier", 33, "England", "RB", 76, 2],
    ["Václav Černý", 27, "Czechia", "RW", 75, 18],
    ["Nedim Bajrami", 25, "Albania", "CAM", 74, 14],
    ["Mohamed Diomande", 23, "IvoryCoast", "CM", 74, 10],
    ["Nicolas Raskin", 23, "Belgium", "CDM", 74, 43],
    ["Cyriel Dessers", 30, "Nigeria", "ST", 74, 9],
    ["John Souttar", 28, "Scotland", "CB", 73, 5],
    ["Robin Pröpper", 31, "Netherlands", "CB", 73, 4],
    ["Jefte", 21, "Brazil", "LB", 72, 22],
    ["Hamza Igamane", 22, "Morocco", "ST", 72, 29],
  ],
  "Club Brugge": [
    ["Hans Vanaken", 32, "Belgium", "CAM", 80, 20],
    ["Christos Tzolis", 22, "Greece", "LW", 78, 8],
    ["Simon Mignolet", 36, "Belgium", "GK", 78, 22],
    ["Andreas Skov Olsen", 25, "Denmark", "RW", 77, 7],
    ["Raphael Onyedika", 23, "Nigeria", "CDM", 77, 15],
    ["Ardon Jashari", 22, "Switzerland", "CM", 77, 30],
    ["Maxime De Cuyper", 24, "Belgium", "LB", 76, 55],
    ["Joel Ordóñez", 20, "Ecuador", "CB", 75, 4],
    ["Brandon Mechele", 31, "Belgium", "CB", 75, 44],
    ["Ferran Jutglà", 25, "Spain", "ST", 75, 9],
    ["Joaquin Seys", 19, "Belgium", "RB", 73, 65],
  ],
  "Tottenham Hotspur": [
    ["Son Heung-min", 32, "SouthKorea", "LW", 87, 7],
    ["Cristian Romero", 26, "Argentina", "CB", 84, 17],
    ["Dejan Kulusevski", 24, "Sweden", "RW", 83, 21],
    ["Micky van de Ven", 23, "Netherlands", "CB", 83, 37],
    ["James Maddison", 28, "England", "CAM", 83, 10],
    ["Guglielmo Vicario", 28, "Italy", "GK", 83, 13],
    ["Pedro Porro", 25, "Spain", "RB", 81, 23],
    ["Dominic Solanke", 27, "England", "ST", 81, 19],
    ["Yves Bissouma", 28, "Mali", "CDM", 80, 8],
    ["Destiny Udogie", 22, "Italy", "LB", 79, 13],
    ["Pape Sarr", 22, "Senegal", "CM", 78, 29],
  ],
  "Newcastle United": [
    ["Alexander Isak", 25, "Sweden", "ST", 87, 14],
    ["Bruno Guimarães", 27, "Brazil", "CM", 84, 39],
    ["Anthony Gordon", 23, "England", "LW", 83, 10],
    ["Sandro Tonali", 24, "Italy", "CM", 83, 8],
    ["Sven Botman", 24, "Netherlands", "CB", 82, 4],
    ["Nick Pope", 32, "England", "GK", 81, 22],
    ["Fabian Schär", 33, "Switzerland", "CB", 81, 5],
    ["Joelinton", 28, "Brazil", "CM", 81, 7],
    ["Kieran Trippier", 34, "England", "RB", 80, 2],
    ["Jacob Murphy", 29, "England", "RW", 78, 23],
    ["Lewis Hall", 20, "England", "LB", 77, 20],
  ],
  "Aston Villa": [
    ["Emiliano Martínez", 32, "Argentina", "GK", 87, 1],
    ["Ollie Watkins", 29, "England", "ST", 84, 11],
    ["Youri Tielemans", 27, "Belgium", "CM", 82, 8],
    ["Pau Torres", 27, "Spain", "CB", 82, 14],
    ["Ezri Konsa", 27, "England", "CB", 81, 4],
    ["Amadou Onana", 23, "Belgium", "CDM", 80, 24],
    ["Morgan Rogers", 22, "England", "CAM", 80, 27],
    ["Leon Bailey", 27, "Jamaica", "RW", 80, 31],
    ["John McGinn", 30, "Scotland", "CM", 80, 7],
    ["Lucas Digne", 31, "France", "LB", 80, 12],
    ["Matty Cash", 27, "Poland", "RB", 78, 2],
  ],
  "Villarreal": [
    ["Álex Baena", 23, "Spain", "CAM", 82, 16],
    ["Gerard Moreno", 32, "Spain", "ST", 81, 7],
    ["Dani Parejo", 35, "Spain", "CM", 80, 10],
    ["Nicolas Pépé", 29, "IvoryCoast", "RW", 78, 19],
    ["Ayoze Pérez", 31, "Spain", "ST", 78, 22],
    ["Raúl Albiol", 39, "Spain", "CB", 78, 3],
    ["Santi Comesaña", 28, "Spain", "CDM", 77, 4],
    ["Eric Bailly", 30, "IvoryCoast", "CB", 76, 12],
    ["Sergi Cardona", 25, "Spain", "LB", 76, 23],
    ["Diego Conde", 26, "Spain", "GK", 75, 1],
    ["Kiko Femenía", 33, "Spain", "RB", 75, 17],
  ],
  "Real Sociedad": [
    ["Martín Zubimendi", 25, "Spain", "CDM", 83, 4],
    ["Mikel Oyarzabal", 27, "Spain", "LW", 82, 10],
    ["Takefusa Kubo", 23, "Japan", "RW", 82, 14],
    ["Álex Remiro", 29, "Spain", "GK", 80, 1],
    ["Brais Méndez", 27, "Spain", "CAM", 79, 23],
    ["Igor Zubeldia", 27, "Spain", "CB", 78, 5],
    ["Nayef Aguerd", 28, "Morocco", "CB", 78, 21],
    ["Ander Barrenetxea", 23, "Spain", "LW", 76, 7],
    ["Beñat Turrientes", 22, "Spain", "CM", 75, 22],
    ["Aihen Muñoz", 27, "Spain", "LB", 75, 3],
    ["Jon Aramburu", 22, "Venezuela", "RB", 74, 27],
  ],
  "Athletic Bilbao": [
    ["Nico Williams", 22, "Spain", "LW", 86, 17],
    ["Unai Simón", 27, "Spain", "GK", 83, 1],
    ["Iñaki Williams", 30, "Ghana", "RW", 82, 9],
    ["Oihan Sancet", 24, "Spain", "CAM", 81, 8],
    ["Dani Vivian", 25, "Spain", "CB", 80, 3],
    ["Aitor Paredes", 24, "Spain", "CB", 77, 4],
    ["Yuri Berchiche", 34, "Spain", "LB", 77, 17],
    ["Gorka Guruzeta", 28, "Spain", "ST", 77, 12],
    ["Óscar de Marcos", 35, "Spain", "RB", 76, 18],
    ["Beñat Prados", 23, "Spain", "CDM", 76, 16],
    ["Mikel Jauregizar", 21, "Spain", "CM", 74, 15],
  ],
  "Real Betis": [
    ["Antony", 24, "Brazil", "RW", 81, 7],
    ["Giovani Lo Celso", 28, "Argentina", "CAM", 80, 20],
    ["Marc Bartra", 33, "Spain", "CB", 77, 5],
    ["Abde Ezzalzouli", 23, "Morocco", "LW", 77, 10],
    ["Marc Roca", 28, "Spain", "CDM", 77, 21],
    ["Cucho Hernández", 25, "Colombia", "ST", 76, 19],
    ["Natan", 23, "Brazil", "CB", 75, 6],
    ["Ricardo Rodríguez", 32, "Switzerland", "LB", 75, 3],
    ["Youssouf Sabaly", 31, "Senegal", "RB", 75, 23],
    ["Sergi Altimira", 23, "Spain", "CM", 74, 16],
    ["Adrián", 37, "Spain", "GK", 74, 13],
  ],
  "RB Leipzig": [
    ["Loïs Openda", 24, "Belgium", "ST", 84, 17],
    ["Xavi Simons", 21, "Netherlands", "CAM", 83, 10],
    ["Benjamin Šeško", 21, "Slovenia", "ST", 81, 30],
    ["Péter Gulácsi", 34, "Hungary", "GK", 81, 1],
    ["Willi Orbán", 32, "Hungary", "CB", 80, 4],
    ["Xaver Schlager", 27, "Austria", "CDM", 80, 24],
    ["David Raum", 26, "Germany", "LB", 79, 22],
    ["Castello Lukeba", 22, "France", "CB", 79, 23],
    ["Lutsharel Geertruida", 24, "Netherlands", "RB", 78, 3],
    ["Antonio Nusa", 19, "Norway", "LW", 76, 7],
    ["Nicolas Seiwald", 23, "Austria", "CM", 76, 13],
  ],
  "VfB Stuttgart": [
    ["Deniz Undav", 28, "Germany", "ST", 81, 26],
    ["Alexander Nübel", 28, "Germany", "GK", 80, 33],
    ["Angelo Stiller", 23, "Germany", "CM", 79, 6],
    ["Ermedin Demirović", 26, "Bosnia", "ST", 79, 9],
    ["Chris Führich", 26, "Germany", "LW", 78, 10],
    ["Maximilian Mittelstädt", 27, "Germany", "LB", 78, 7],
    ["Atakan Karazor", 28, "Turkey", "CDM", 77, 16],
    ["Enzo Millot", 22, "France", "CAM", 77, 8],
    ["Anthony Rouault", 23, "France", "CB", 76, 29],
    ["Jeff Chabot", 26, "Germany", "CB", 76, 24],
    ["Josha Vagnoman", 24, "Germany", "RB", 75, 4],
  ],
  "Lazio": [
    ["Mattia Zaccagni", 29, "Italy", "LW", 82, 10],
    ["Valentín Castellanos", 26, "Argentina", "ST", 80, 11],
    ["Mattéo Guendouzi", 25, "France", "CM", 80, 8],
    ["Alessio Romagnoli", 29, "Italy", "CB", 79, 13],
    ["Ivan Provedel", 30, "Italy", "GK", 79, 94],
    ["Nicolò Rovella", 23, "Italy", "CDM", 78, 6],
    ["Pedro", 37, "Spain", "RW", 78, 9],
    ["Mario Gila", 24, "Spain", "CB", 77, 34],
    ["Adam Marušić", 32, "Montenegro", "RB", 77, 77],
    ["Nuno Tavares", 24, "Portugal", "LB", 77, 30],
    ["Gustav Isaksen", 23, "Denmark", "RW", 77, 18],
  ],
  "Atalanta": [
    ["Ademola Lookman", 27, "Nigeria", "LW", 85, 11],
    ["Mateo Retegui", 25, "Italy", "ST", 83, 32],
    ["Éderson", 25, "Brazil", "CM", 82, 13],
    ["Charles De Ketelaere", 23, "Belgium", "CAM", 81, 17],
    ["Marten de Roon", 33, "Netherlands", "CDM", 80, 15],
    ["Isak Hien", 25, "Sweden", "CB", 78, 4],
    ["Marco Carnesecchi", 24, "Italy", "GK", 78, 29],
    ["Davide Zappacosta", 32, "Italy", "RB", 78, 77],
    ["Sead Kolašinac", 31, "Bosnia", "CB", 78, 23],
    ["Berat Djimsiti", 31, "Albania", "CB", 77, 19],
    ["Matteo Ruggeri", 22, "Italy", "LB", 77, 22],
  ],
  "Monaco": [
    ["Aleksandr Golovin", 28, "Russia", "CM", 80, 10],
    ["Denis Zakaria", 28, "Switzerland", "CDM", 80, 6],
    ["Folarin Balogun", 23, "USA", "ST", 78, 9],
    ["Takumi Minamino", 29, "Japan", "CAM", 78, 18],
    ["Thilo Kehrer", 28, "Germany", "CB", 78, 5],
    ["Vanderson", 23, "Brazil", "RB", 77, 2],
    ["Wilfried Singo", 24, "IvoryCoast", "CB", 77, 17],
    ["Caio Henrique", 27, "Brazil", "LB", 78, 12],
    ["Maghnes Akliouche", 22, "France", "RW", 77, 11],
    ["Radosław Majecki", 25, "Poland", "GK", 76, 1],
    ["Lamine Camara", 20, "Senegal", "CM", 75, 15],
  ],
  "Lille": [
    ["Jonathan David", 24, "Canada", "ST", 83, 9],
    ["Lucas Chevalier", 23, "France", "GK", 81, 30],
    ["Edon Zhegrova", 25, "Kosovo", "RW", 78, 23],
    ["Benjamin André", 34, "France", "CDM", 78, 21],
    ["Alexsandro", 25, "Brazil", "CB", 77, 3],
    ["Bafodé Diakité", 23, "France", "CB", 76, 18],
    ["Hákon Haraldsson", 21, "Iceland", "CAM", 76, 7],
    ["Thomas Meunier", 33, "Belgium", "RB", 76, 12],
    ["Gabriel Gudmundsson", 25, "Sweden", "LB", 75, 5],
    ["Osame Sahraoui", 23, "Morocco", "LW", 74, 8],
    ["Ayyoub Bouaddi", 17, "France", "CM", 74, 32],
  ],
  "Flamengo": [
    ["Giorgian de Arrascaeta", 30, "Uruguay", "CAM", 81, 10],
    ["Pedro", 27, "Brazil", "ST", 80, 9],
    ["Gerson", 27, "Brazil", "CM", 80, 8],
    ["Gabriel Barbosa", 28, "Brazil", "ST", 79, 10],
    ["Erick Pulgar", 30, "Chile", "CDM", 78, 5],
    ["Léo Ortiz", 28, "Brazil", "CB", 78, 3],
    ["Agustín Rossi", 29, "Argentina", "GK", 78, 1],
    ["Léo Pereira", 28, "Brazil", "CB", 77, 4],
    ["Everton Soares", 28, "Brazil", "LW", 77, 11],
    ["Ayrton Lucas", 27, "Brazil", "LB", 76, 6],
    ["Guillermo Varela", 31, "Uruguay", "RB", 75, 2],
  ],
  "Corinthians": [
    ["Memphis Depay", 30, "Netherlands", "CF", 79, 9],
    ["Yuri Alberto", 23, "Brazil", "ST", 77, 9],
    ["Rodrigo Garro", 26, "Argentina", "CAM", 77, 10],
    ["Hugo Souza", 25, "Brazil", "GK", 75, 1],
    ["André Carrillo", 33, "Peru", "CM", 75, 19],
    ["Félix Torres", 27, "Ecuador", "CB", 74, 3],
    ["André Ramalho", 32, "Brazil", "CB", 74, 5],
    ["Ángel Romero", 32, "Paraguay", "RW", 74, 11],
    ["Raniele", 28, "Brazil", "CDM", 74, 14],
    ["Matheuzinho", 24, "Brazil", "RB", 73, 2],
    ["Matheus Bidu", 25, "Brazil", "LB", 72, 21],
  ],
  "River Plate": [
    ["Franco Mastantuono", 17, "Argentina", "CAM", 78, 30],
    ["Miguel Borja", 31, "Colombia", "ST", 77, 9],
    ["Franco Armani", 38, "Argentina", "GK", 77, 1],
    ["Marcos Acuña", 33, "Argentina", "LB", 77, 18],
    ["Claudio Echeverri", 18, "Argentina", "CAM", 76, 19],
    ["Germán Pezzella", 33, "Argentina", "CB", 76, 6],
    ["Facundo Colidio", 24, "Argentina", "LW", 75, 11],
    ["Paulo Díaz", 30, "Chile", "CB", 75, 17],
    ["Maximiliano Meza", 32, "Argentina", "RW", 75, 8],
    ["Rodrigo Aliendro", 33, "Argentina", "CDM", 74, 29],
    ["Fabricio Bustos", 28, "Argentina", "RB", 74, 4],
  ],
  "Boca Juniors": [
    ["Edinson Cavani", 37, "Uruguay", "ST", 79, 10],
    ["Ander Herrera", 35, "Spain", "CM", 77, 21],
    ["Agustín Marchesín", 36, "Argentina", "GK", 77, 1],
    ["Miguel Merentiel", 28, "Uruguay", "ST", 76, 16],
    ["Marcos Rojo", 34, "Argentina", "CB", 75, 6],
    ["Luis Advíncula", 34, "Peru", "RB", 74, 17],
    ["Kevin Zenón", 23, "Argentina", "LW", 74, 22],
    ["Cristian Lema", 34, "Argentina", "CB", 74, 2],
    ["Marcelo Saracchi", 26, "Uruguay", "LB", 73, 3],
    ["Exequiel Zeballos", 22, "Argentina", "RW", 73, 7],
    ["Milton Delgado", 19, "Argentina", "CDM", 73, 43],
  ],
  "Red Bull Salzburg": [
    ["Oscar Gloukh", 20, "Israel", "CAM", 76, 30],
    ["Karim Konaté", 20, "IvoryCoast", "ST", 75, 9],
    ["Maurits Kjærgaard", 21, "Denmark", "CM", 74, 14],
    ["Mads Bidstrup", 23, "Denmark", "CDM", 74, 18],
    ["Alexander Schlager", 28, "Austria", "GK", 74, 1],
    ["Amar Dedić", 22, "Bosnia", "RB", 74, 70],
    ["Samson Baidoo", 20, "Austria", "CB", 73, 23],
    ["Kamil Piątkowski", 24, "Poland", "CB", 73, 6],
    ["Aleksa Terzić", 25, "Serbia", "LB", 73, 3],
    ["Dorgeles Nene", 22, "Mali", "LW", 73, 45],
    ["Petar Ratkov", 21, "Serbia", "ST", 72, 9],
  ],
  "Olympiacos": [
    ["Ayoub El Kaabi", 31, "Morocco", "ST", 80, 9],
    ["Gelson Martins", 29, "Portugal", "RW", 76, 10],
    ["Chiquinho", 29, "Portugal", "CAM", 75, 8],
    ["Panagiotis Retsos", 26, "Greece", "CB", 75, 45],
    ["David Carmo", 25, "Portugal", "CB", 75, 13],
    ["Rodinei", 32, "Brazil", "RB", 75, 23],
    ["Santiago Hezze", 23, "Argentina", "CDM", 74, 5],
    ["Francisco Ortega", 25, "Argentina", "LB", 74, 3],
    ["Roman Yaremchuk", 29, "Ukraine", "ST", 74, 7],
    ["Kristoffer Velde", 25, "Norway", "LW", 73, 11],
    ["Konstantinos Tzolakis", 22, "Greece", "GK", 73, 88],
  ],
  "FC Copenhagen": [
    ["Viktor Claesson", 32, "Sweden", "CAM", 76, 7],
    ["Mohamed Elyounoussi", 30, "Norway", "LW", 75, 10],
    ["Thomas Delaney", 33, "Denmark", "CDM", 75, 27],
    ["Jordan Larsson", 27, "Sweden", "ST", 74, 11],
    ["Lukas Lerager", 31, "Denmark", "CM", 74, 6],
    ["Denis Vavro", 28, "Slovakia", "CB", 74, 3],
    ["Kevin Diks", 28, "Indonesia", "CB", 74, 2],
    ["Andreas Cornelius", 31, "Denmark", "ST", 73, 14],
    ["Giorgi Gocholeishvili", 23, "Georgia", "RB", 73, 22],
    ["Birger Meling", 30, "Norway", "LB", 73, 24],
    ["Nathan Trott", 26, "England", "GK", 72, 1],
  ],
  "Dinamo Zagreb": [
    ["Martin Baturina", 21, "Croatia", "CAM", 77, 10],
    ["Bruno Petković", 30, "Croatia", "ST", 76, 9],
    ["Arijan Ademi", 33, "NorthMacedonia", "CDM", 74, 5],
    ["Josip Mišić", 30, "Croatia", "CM", 74, 27],
    ["Kévin Théophile-Catherine", 35, "France", "CB", 74, 28],
    ["Ivan Nevistić", 26, "Croatia", "GK", 73, 33],
    ["Stefan Ristovski", 32, "NorthMacedonia", "RB", 73, 13],
    ["Dario Špikić", 25, "Croatia", "RW", 73, 7],
    ["Maxime Bernauer", 26, "France", "CB", 72, 4],
    ["Ronaël Pierre-Gabriel", 26, "France", "LB", 72, 3],
    ["Sandro Kulenović", 25, "Croatia", "ST", 72, 17],
  ],
  "Red Star Belgrade": [
    ["Cherif Ndiaye", 28, "Senegal", "ST", 74, 9],
    ["Silas", 26, "DR Congo", "RW", 74, 7],
    ["Mirko Ivanić", 31, "Serbia", "CAM", 74, 8],
    ["Timi Max Elšnik", 26, "Slovenia", "CM", 74, 21],
    ["Rade Krunić", 31, "Bosnia", "CDM", 74, 6],
    ["Omri Glazer", 28, "Israel", "GK", 74, 18],
    ["Uroš Spajić", 31, "Serbia", "CB", 73, 5],
    ["Nasser Djiga", 22, "BurkinaFaso", "CB", 73, 3],
    ["Peter Olayinka", 29, "Nigeria", "LW", 73, 14],
    ["Ognjen Mimović", 20, "Serbia", "RB", 72, 2],
    ["Milan Rodić", 33, "Serbia", "LB", 72, 23],
  ],
  "Al Ahly": [
    ["Wessam Abou Ali", 25, "Palestine", "ST", 74, 9],
    ["Percy Tau", 30, "SouthAfrica", "RW", 73, 10],
    ["Emam Ashour", 26, "Egypt", "CAM", 74, 22],
    ["Marwan Attia", 26, "Egypt", "CDM", 73, 13],
    ["Hussein El Shahat", 32, "Egypt", "LW", 73, 14],
    ["Mohamed El Shenawy", 36, "Egypt", "GK", 74, 1],
    ["Ramy Rabia", 31, "Egypt", "CB", 72, 5],
    ["Yasser Ibrahim", 31, "Egypt", "CB", 72, 6],
    ["Mohamed Hany", 28, "Egypt", "RB", 72, 30],
    ["Yahya Attiyat Allah", 29, "Morocco", "LB", 71, 24],
    ["Kahraba", 30, "Egypt", "ST", 71, 7],
  ],
};

// ============ helpers ============

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${to(f(0))}${to(f(8))}${to(f(4))}`;
}

export function shortFor(name: string, taken: Set<string>): string {
  const clean = name.replace(/[^A-Za-zÀ-ÿ ]/g, "").split(" ").filter(Boolean);
  const strip = new Set(["FC", "SC", "AC", "AS", "CF", "FK", "SK", "IF", "BK", "SV", "TSV", "SCR", "RB", "KV", "OH", "OFK", "IMT", "OB", "OGC"]);
  const words = clean.filter((w) => !strip.has(w.toUpperCase()));
  const base = words.length ? words : clean;
  // longest word's first 3 letters
  const longest = [...base].sort((a, b) => b.length - a.length)[0] ?? name;
  let short = longest.replace(/[^A-Za-zÀ-ÿ]/g, "").slice(0, 3).toUpperCase();
  if (short.length < 2) short = (name.slice(0, 3) || "CLB").toUpperCase();
  if (!taken.has(short)) {
    taken.add(short);
    return short;
  }
  // fallback: initials
  const initials = base.map((w) => w[0]).join("").slice(0, 3).toUpperCase();
  if (initials.length >= 2 && !taken.has(initials)) {
    taken.add(initials);
    return initials;
  }
  let i = 2;
  while (taken.has(`${short}${i}`)) i++;
  taken.add(`${short}${i}`);
  return `${short}${i}`;
}

export function clubDefaults(rep: number, seed: number): { cap: number; balM: number; fans: number; c1: string; c2: string } {
  const rnd = (n: number) => {
    const x = Math.sin(seed * 9973 + n * 613) * 43758.5453;
    return x - Math.floor(x);
  };
  const cap =
    rep >= 82 ? 40000 + Math.floor(rnd(1) * 20000) :
    rep >= 78 ? 30000 + Math.floor(rnd(1) * 12000) :
    rep >= 74 ? 22000 + Math.floor(rnd(1) * 10000) :
    rep >= 70 ? 14000 + Math.floor(rnd(1) * 8000) : 8000 + Math.floor(rnd(1) * 7000);
  const balM =
    rep >= 85 ? 120 + Math.floor(rnd(2) * 80) :
    rep >= 80 ? 60 + Math.floor(rnd(2) * 60) :
    rep >= 75 ? 25 + Math.floor(rnd(2) * 35) :
    rep >= 70 ? 10 + Math.floor(rnd(2) * 15) : 4 + Math.floor(rnd(2) * 7);
  const fans =
    rep >= 85 ? 8000000 + Math.floor(rnd(3) * 17000000) :
    rep >= 80 ? 3000000 + Math.floor(rnd(3) * 7000000) :
    rep >= 75 ? 1000000 + Math.floor(rnd(3) * 3000000) :
    rep >= 70 ? 300000 + Math.floor(rnd(3) * 900000) : 80000 + Math.floor(rnd(3) * 320000);
  const hue = Math.floor(rnd(4) * 360);
  return { cap, balM, fans, c1: hslToHex(hue, 65, 45), c2: hslToHex((hue + 50) % 360, 60, 22) };
}

// ---- placeholder (temporary, clearly-marked) squad name pools ----
const POOLS: Record<string, { first: string[]; last: string[] }> = {
  latin: {
    first: ["Lucas", "Mateo", "Santiago", "Thiago", "Diego", "Rafael", "Gabriel", "Felipe", "Andrés", "Carlos", "Miguel", "Pablo", "Javier", "Nico", "Dani", "Marco", "Leo", "Adrián", "Bruno", "Caio", "Enzo", "Franco", "Hugo", "Iván", "Joaquín", "Lautaro", "Martín", "Matías", "Nacho", "Rodrigo", "Sergio", "Tomás", "Vitor", "Alex", "Cristian", "David", "Emilio", "Raul"],
    last: ["García", "Silva", "Santos", "Fernández", "López", "Martínez", "Costa", "Pereira", "Rodríguez", "Sánchez", "Almeida", "Barbosa", "Carvalho", "Castro", "Ferreira", "Flores", "Fuentes", "Gómez", "González", "Herrera", "Jiménez", "Lima", "Medina", "Morales", "Moreno", "Muñoz", "Navarro", "Oliveira", "Ortiz", "Ramos", "Reyes", "Ribeiro", "Rocha", "Romero", "Ruiz", "Vargas", "Torres", "Vega"],
  },
  arabic: {
    first: ["Mohammed", "Ahmed", "Ali", "Omar", "Khalid", "Youssef", "Ibrahim", "Hassan", "Hussein", "Abdullah", "Abdulaziz", "Fahad", "Faisal", "Tariq", "Bilal", "Karim", "Mahmoud", "Mostafa", "Nasser", "Rami", "Saad", "Salem", "Sultan", "Talal", "Waleed", "Zaid", "Hamad", "Majed", "Nawaf", "Rayan", "Sami", "Adel", "Hatem", "Jaber", "Fawaz", "Raed", "Anas", "Maher"],
    last: ["Al-Harbi", "Al-Otaibi", "Al-Qahtani", "Al-Shammari", "Al-Dossari", "Al-Mutairi", "Al-Ghamdi", "Al-Zahrani", "Hassan", "Ibrahim", "Mahmoud", "Abdelaziz", "El-Sayed", "Mansour", "Farouk", "Nasser", "Salem", "Rashid", "Khalifa", "Al-Farsi", "Haddad", "Khoury", "Aziz", "Karam", "Saidi", "Benali", "Trabelsi", "Al-Ahmad", "Al-Khalidi", "Al-Rashid", "Hamdan", "Osman", "Sharif", "Tawfik", "Zakaria", "Eid", "Barakat", "Haddad"],
  },
  african: {
    first: ["Kofi", "Kwame", "Yaya", "Moussa", "Ibrahim", "Sekou", "Abdoulaye", "Cheikh", "Idrissa", "Kalidou", "Sadio", "Ismaila", "Victor", "Samuel", "Emmanuel", "Daniel", "Peter", "John", "William", "David", "Chidi", "Emeka", "Tunde", "Seun", "Olumide", "Kwadwo", "Yaw", "Kaleb", "Tendai", "Bongani", "Sipho", "Thabo", "Kagiso", "Lebogang", "Sibusiso", "Ayanda", "Fortune", "Prince"],
    last: ["Diallo", "Traoré", "Koné", "Touré", "Camara", "Cissé", "Diarra", "Keita", "Sow", "Ndiaye", "Diop", "Sarr", "Mendy", "Bah", "Barry", "Conteh", "Kamara", "Sesay", "Koroma", "Okafor", "Adeyemi", "Balogun", "Mensah", "Boateng", "Appiah", "Owusu", "Asante", "Dlamini", "Ngcobo", "Zulu", "Khumalo", "Mokoena", "Sithole", "Moyo", "Ncube", "Chirwa", "Banda", "Phiri"],
  },
  asian: {
    first: ["Ren", "Yuto", "Sho", "Takumi", "Kaito", "Haruto", "Sota", "Daichi", "Hayato", "Koki", "Riku", "Shun", "Taiga", "Yuki", "Min-jun", "Ji-hoon", "Dong-hyun", "Seung-min", "Jae-sung", "Tae-hyun", "Hyun-woo", "Jun-seok", "Sung-min", "Kyung-ho", "Wei", "Chen", "Lei", "Tao", "Ming", "Jian", "Xin", "Hao", "Liang", "Bo", "Feng", "Kang", "Daisuke", "Jin"],
    last: ["Tanaka", "Suzuki", "Yamamoto", "Nakamura", "Kobayashi", "Ito", "Watanabe", "Kato", "Yoshida", "Yamada", "Kimura", "Hayashi", "Shimizu", "Mori", "Abe", "Ikeda", "Hashimoto", "Ishikawa", "Kim", "Lee", "Park", "Choi", "Jung", "Kang", "Cho", "Yoon", "Jang", "Shin", "Han", "Oh", "Wang", "Li", "Zhang", "Liu", "Chen", "Yang", "Huang", "Sato"],
  },
  european: {
    first: ["Luca", "Marco", "Matteo", "Alessandro", "Francesco", "Andrea", "Davide", "Simone", "Luka", "Marko", "Ivan", "Nikola", "Stefan", "Milan", "Filip", "Jonas", "Felix", "Leon", "Noah", "Elias", "Emil", "Oliver", "Viktor", "Anton", "Daniel", "Martin", "Tomas", "Pavel", "Jakub", "Adam", "Mateusz", "Kacper", "Bartosz", "Piotr", "Aleksander", "Kristian", "Sander", "Erik"],
    last: ["Rossi", "Bianchi", "Ferrari", "Russo", "Marino", "Novak", "Kovac", "Horvat", "Petrovic", "Jovanovic", "Nikolic", "Muller", "Schmidt", "Weber", "Fischer", "Meyer", "Johansson", "Eriksson", "Nielsen", "Jensen", "Hansen", "Petersen", "Kowalski", "Nowak", "Wisniewski", "Zielinski", "Kowalczyk", "Mazur", "Krawczyk", "Piotrowski", "Dvorak", "Svoboda", "Prochazka", "Nagy", "Kovacs", "Szabo", "Popov", "Ivanov"],
  },
};

const NAT_POOL: Record<string, string> = {
  Spain: "latin", Portugal: "latin", Brazil: "latin", Argentina: "latin",
  SaudiArabia: "arabic", UAE: "arabic", Egypt: "arabic", Qatar: "arabic",
  SouthAfrica: "african", Senegal: "african", Nigeria: "african", Ghana: "african", Cameroon: "african", Mali: "african", Morocco: "african",
  Japan: "asian", SouthKorea: "asian",
};

export const SQUAD_TEMPLATE = ["GK", "GK", "RB", "CB", "CB", "CB", "LB", "CDM", "CM", "CM", "CAM", "RM", "LM", "ST", "ST", "RW"];

function mulberry(seed: number) {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Build placeholder squad (temporary players — flagged isPlaceholder, shown with ⏳)
export function buildPlaceholderSquad(nat: string, rep: number, seed: number, count = 16): PlayerSeed[] {
  const rnd = mulberry(seed);
  const pool = POOLS[NAT_POOL[nat] ?? "european"];
  const used = new Set<string>();
  const numbers = Array.from({ length: 99 }, (_, i) => i + 1).sort(() => rnd() - 0.5);
  const out: PlayerSeed[] = [];
  for (let i = 0; i < count; i++) {
    let name = "";
    let guard = 0;
    do {
      const f = pool.first[Math.floor(rnd() * pool.first.length)];
      const l = pool.last[Math.floor(rnd() * pool.last.length)];
      name = `${f} ${l}`;
      guard++;
    } while (used.has(name) && guard < 30);
    used.add(name);
    const pos = SQUAD_TEMPLATE[i % SQUAD_TEMPLATE.length];
    const overall = Math.max(50, Math.min(79, Math.round(rep - 14 + rnd() * 12)));
    const age = 18 + Math.floor(rnd() * 17);
    out.push([name, age, nat, pos, overall, numbers[i]]);
  }
  return out;
}

export function totalClubs(): number {
  return LEAGUES30.reduce((a, l) => a + l.clubs.length, 0);
}

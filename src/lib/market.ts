/**
 * محرك السوق — يولّد بيانات أسعار حقيقية الشكل (شموع OHLCV) بشكل حتمي.
 * كل شمعة تُحسب من بذرة ثابتة + فهرس زمني، لذا النتائج متطابقة بين الطلبات
 * وتتطور مع الوقت الحقيقي تمامًا مثل تغذية سوق حية.
 */

export type InstrumentType = "crypto" | "stocks" | "commodities" | "fx" | "indices";

export interface Instrument {
  symbol: string;
  base: string;
  quote: string;
  nameAr: string;
  nameEn: string;
  type: InstrumentType;
  anchorPrice: number;
  dailyVol: number;
  drift: number;
  baseVolume: number;
  decimals: number;
  market: string;
  session: "24/7" | "تداول يومي";
}

const DAY_MS = 86_400_000;
const ANCHOR_DAY = Math.floor(Date.UTC(2019, 0, 1) / DAY_MS);

/** ساعة السوق — تُستدعى خارج مرحلة الرسم لتجنّب عدم ثبات القيم */
export function marketNow(): number {
  return Date.now();
}

export const INSTRUMENTS: Instrument[] = [
  mk("BTC/USDT", "بيتكوين", "Bitcoin", "crypto", 71_400, 0.034, 0.0012, 28_400, 2, "كريبتو"),
  mk("ETH/USDT", "إيثيريوم", "Ethereum", "crypto", 3_180, 0.040, 0.0010, 184_000, 2, "كريبتو"),
  mk("SOL/USDT", "سولانا", "Solana", "crypto", 148.6, 0.054, 0.0016, 4_200_000, 3, "كريبتو"),
  mk("BNB/USDT", "بينانس كوين", "BNB", "crypto", 486, 0.030, 0.0007, 92_000, 2, "كريبتو"),
  mk("XRP/USDT", "ريبل", "XRP", "crypto", 0.582, 0.043, 0.0005, 12_400_000, 4, "كريبتو"),
  mk("DOGE/USDT", "دوج كوين", "Dogecoin", "crypto", 0.142, 0.061, 0.0004, 88_000_000, 5, "كريبتو"),
  mk("LINK/USDT", "تشين لينك", "Chainlink", "crypto", 14.62, 0.047, 0.0008, 1_640_000, 3, "كريبتو"),
  mk("ADA/USDT", "كاردانو", "Cardano", "crypto", 0.452, 0.048, 0.0003, 9_800_000, 4, "كريبتو"),
  mk("2222.SR", "أرامكو السعودية", "Saudi Aramco", "stocks", 27.45, 0.0142, 0.0002, 46_000_000, 2, "أسهم سعودية"),
  mk("2010.SR", "سابك", "SABIC", "stocks", 68.2, 0.0186, 0.0001, 8_400_000, 2, "أسهم سعودية"),
  mk("1180.SR", "الأهلي السعودي", "Saudi National Bank", "stocks", 38.9, 0.0168, 0.0002, 12_600_000, 2, "أسهم سعودية"),
  mk("AAPL", "أبل", "Apple Inc.", "stocks", 191.4, 0.0162, 0.0005, 62_000_000, 2, "أسهم أمريكية"),
  mk("NVDA", "إنفيديا", "NVIDIA Corp.", "stocks", 132.8, 0.0312, 0.0014, 41_000_000, 2, "أسهم أمريكية"),
  mk("TSLA", "تسلا", "Tesla Inc.", "stocks", 242.6, 0.0365, 0.0004, 88_000_000, 2, "أسهم أمريكية"),
  mk("MSFT", "مايكروسوفت", "Microsoft", "stocks", 372.1, 0.0148, 0.0005, 26_000_000, 2, "أسهم أمريكية"),
  mk("AMZN", "أمازون", "Amazon", "stocks", 152.8, 0.0198, 0.0006, 44_000_000, 2, "أسهم أمريكية"),
  mk("XAU/USD", "الذهب", "Gold Spot", "commodities", 2_348, 0.0094, 0.0004, 214_000, 2, "معادن"),
  mk("XAG/USD", "الفضة", "Silver Spot", "commodities", 28.4, 0.0172, 0.0003, 1_240_000, 3, "معادن"),
  mk("WTI", "نفط خام", "WTI Crude Oil", "commodities", 74.6, 0.0234, -0.0001, 486_000, 2, "طاقة"),
  mk("BRENT", "برنت", "Brent Crude", "commodities", 79.3, 0.0218, -0.0001, 392_000, 2, "طاقة"),
  mk("EUR/USD", "يورو / دولار", "Euro FX", "fx", 1.0842, 0.0048, 0.00002, 980_000, 4, "عملات"),
  mk("USD/JPY", "دولار / ين", "USD Yen", "fx", 152.6, 0.0056, 0.00004, 742_000, 3, "عملات"),
  mk("USD/SAR", "دولار / ريال", "USD Riyal", "fx", 3.7504, 0.0004, 0, 512_000, 4, "عملات"),
  mk("TASI", "مؤشر تاسي", "Tadawul All Share", "indices", 12_180, 0.0098, 0.0002, 1_840_000, 2, "مؤشرات"),
  mk("NAS100", "ناسداك 100", "Nasdaq 100", "indices", 20_480, 0.0132, 0.0008, 4_620_000, 2, "مؤشرات"),
  mk("SPX500", "إس آند بي 500", "S&P 500", "indices", 5_860, 0.0092, 0.0005, 3_180_000, 2, "مؤشرات"),
];

function mk(
  symbol: string,
  nameAr: string,
  nameEn: string,
  type: InstrumentType,
  anchorPrice: number,
  dailyVol: number,
  drift: number,
  baseVolume: number,
  decimals: number,
  market: string,
): Instrument {
  const [base, quote = ""] = symbol.split("/");
  return {
    symbol,
    base: base.replace(".SR", ""),
    quote,
    nameAr,
    nameEn,
    type,
    anchorPrice,
    dailyVol,
    drift,
    baseVolume,
    decimals,
    market,
    session: type === "crypto" ? "24/7" : "تداول يومي",
  };
}

const bySymbol = new Map(INSTRUMENTS.map((i) => [i.symbol, i]));

export function getInstrument(symbol: string): Instrument | undefined {
  return bySymbol.get(symbol.toUpperCase());
}

export const INTERVALS = [
  { value: "1m", label: "1د", seconds: 60 },
  { value: "5m", label: "5د", seconds: 300 },
  { value: "15m", label: "15د", seconds: 900 },
  { value: "1h", label: "1س", seconds: 3600 },
  { value: "4h", label: "4س", seconds: 14400 },
  { value: "1D", label: "1ي", seconds: 86400 },
  { value: "1W", label: "1أ", seconds: 604800 },
] as const;

export type IntervalValue = (typeof INTERVALS)[number]["value"];

export function intervalSeconds(v: string): number {
  return INTERVALS.find((i) => i.value === v)?.seconds ?? 3600;
}

/* ----------------------------- عشوائية حتمية ----------------------------- */

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(rnd: () => number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rnd();
  while (v === 0) v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/* ------------------------------ العمود الفقري ----------------------------- */

interface Spine {
  lastDay: number;
  closes: number[]; // index 0 => ANCHOR_DAY
}

const spineCache = new Map<string, Spine>();

/**
 * عملية أورنشتاين–أولنبيك (ارتداد نحو المتوسط) على لوغاريتم السعر.
 * تحافظ على الأسعار داخل نطاق واقعي حول سعر الإسناد مهما طالت المدة،
 * مع موجات اتجاه (regimes) تصنع قممًا وقيعانًا مقنعة على الشارت.
 */
const KAPPA = 0.028;

function spine(inst: Instrument, toDay: number): Spine {
  let sp = spineCache.get(inst.symbol);
  if (!sp) {
    sp = { lastDay: ANCHOR_DAY - 1, closes: [] };
    spineCache.set(inst.symbol, sp);
  }
  if (sp.lastDay >= toDay) return sp;

  const rnd = mulberry32(hashStr(inst.symbol) ^ 0x9e3779b9);
  const warm = mulberry32(hashStr(inst.symbol) ^ 0x9e3779b9);
  const phase = warm() * Math.PI * 2;
  const phase2 = warm() * Math.PI * 2;
  const phase3 = warm() * Math.PI * 2;
  const cycleA = 95 + Math.floor(warm() * 70);
  const cycleB = 260 + Math.floor(warm() * 190);
  const mu = Math.log(inst.anchorPrice);
  const band = 11 + inst.dailyVol * 260; // سعة الموجات الاتجاهية

  if (sp.closes.length === 0) {
    sp.closes.push(inst.anchorPrice);
    sp.lastDay = ANCHOR_DAY;
  }

  let lp = Math.log(sp.closes[sp.closes.length - 1]);
  for (let d = sp.lastDay + 1; d <= toDay; d++) {
    const k = d - ANCHOR_DAY;
    const regime =
      0.62 * Math.sin((2 * Math.PI * k) / cycleA + phase) +
      0.3 * Math.sin((2 * Math.PI * k) / cycleB + phase2) +
      0.08 * Math.sin((2 * Math.PI * k) / 23.5 + phase3);
    const centre = mu + regime * band * inst.dailyVol;
    const shock = rnd() < 0.011 ? gauss(rnd) * inst.dailyVol * 3.1 : 0;
    lp +=
      KAPPA * (centre - lp) +
      inst.drift +
      gauss(rnd) * inst.dailyVol * 0.82 +
      shock;
    sp.closes.push(Math.exp(lp));
  }
  sp.lastDay = toDay;
  return sp;
}

function dayClose(inst: Instrument, dayIdx: number): number {
  const sp = spine(inst, dayIdx);
  const i = dayIdx - ANCHOR_DAY;
  return sp.closes[Math.max(0, Math.min(i, sp.closes.length - 1))];
}

/* --------------------------------- الجسر -------------------------------- */

interface Bridge {
  prices: Float64Array; // N+1 values, index 0 = open of day
  N: number;
  dayIdx: number;
}

const bridgeCache = new Map<string, Bridge>();

function bridge(inst: Instrument, dayIdx: number, intervalSec: number): Bridge {
  const key = `${inst.symbol}|${dayIdx}|${intervalSec}`;
  const hit = bridgeCache.get(key);
  if (hit) return hit;

  const N = Math.max(1, Math.floor(86_400 / intervalSec));
  const rnd = mulberry32(hashStr(`${inst.symbol}:${dayIdx}:${intervalSec}`));
  const open = dayClose(inst, dayIdx - 1);
  const close = dayClose(inst, dayIdx);
  const logRatio = Math.log(close / open);
  const sig = (inst.dailyVol / Math.sqrt(N)) * 1.75;

  const steps = new Float64Array(N + 1);
  let acc = 0;
  for (let k = 1; k <= N; k++) {
    acc += gauss(rnd);
    steps[k] = acc;
  }
  const total = steps[N];
  const prices = new Float64Array(N + 1);
  prices[0] = open;
  for (let k = 1; k <= N; k++) {
    const f = k / N;
    prices[k] = open * Math.exp(sig * (steps[k] - f * total) + f * logRatio);
  }

  const b: Bridge = { prices, N, dayIdx };
  if (bridgeCache.size > 400) bridgeCache.clear();
  bridgeCache.set(key, b);
  return b;
}

/* --------------------------------- الشموع -------------------------------- */

export interface Candle {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

function round6(v: number, d: number) {
  const p = Math.pow(10, d);
  return Math.round(v * p) / p;
}

function intradayCandle(
  inst: Instrument,
  idx: number,
  intervalSec: number,
  now: number,
): Candle {
  const startSec = idx * intervalSec;
  const dayIdx = Math.floor(startSec / 86_400);
  const posInDay = startSec - dayIdx * 86_400;
  const k = Math.floor(posInDay / intervalSec);
  const b = bridge(inst, dayIdx, intervalSec);
  const kk = Math.min(k, b.N - 1);
  const o = b.prices[kk];
  let c = b.prices[kk + 1] ?? o;

  const wickRnd = mulberry32(hashStr(`${inst.symbol}:w:${dayIdx}:${k}:${intervalSec}`));
  const sig = (inst.dailyVol / Math.sqrt(b.N)) * 1.4;
  let wickUp = Math.abs(gauss(wickRnd)) * sig * o * 0.85;
  let wickDn = Math.abs(gauss(wickRnd)) * sig * o * 0.85;

  const isForming = startSec + intervalSec > Math.floor(now / 1000);
  if (isForming) {
    const elapsed = (now / 1000 - startSec) / intervalSec;
    const f = Math.max(0, Math.min(1, elapsed));
    c = o * Math.pow(b.prices[kk + 1] / o, f);
    const tickRnd = mulberry32(hashStr(`${inst.symbol}:t:${Math.floor(now / 1000)}`));
    const micro = gauss(tickRnd) * sig * o * 0.28;
    c = c * (1 + micro / Math.max(o, 1e-9));
    const hi = Math.max(o, c);
    const lo = Math.min(o, c);
    wickUp = Math.max(wickUp * f * 0.6, hi * 0.0004);
    wickDn = Math.max(wickDn * f * 0.6, lo * 0.0004);
  }

  const high = Math.max(o, c) + wickUp;
  const low = Math.min(o, c) - wickDn;

  const volRnd = mulberry32(hashStr(`${inst.symbol}:v:${dayIdx}:${k}:${intervalSec}`));
  const ret = Math.abs(Math.log(c / o));
  const uShape = 1 + 1.15 * Math.pow(Math.abs(kk / b.N - 0.5) * 2, 2.2);
  const perBar = inst.baseVolume / b.N;
  const volume = perBar * (0.45 + volRnd() * 1.15) * uShape * (1 + ret / (inst.dailyVol / Math.sqrt(b.N) + 1e-9) * 0.5);

  return {
    time: startSec,
    open: round6(o, inst.decimals + 2),
    high: round6(high, inst.decimals + 2),
    low: round6(low, inst.decimals + 2),
    close: round6(c, inst.decimals + 2),
    volume: Math.round(volume * 100) / 100,
  };
}

function dailyCandle(inst: Instrument, dayIdx: number, now: number): Candle {
  const open = dayClose(inst, dayIdx - 1);
  let close = dayClose(inst, dayIdx);
  const r = mulberry32(hashStr(`${inst.symbol}:d:${dayIdx}`));
  const isForming = (dayIdx + 1) * 86_400 > Math.floor(now / 1000);
  if (isForming) {
    const b = bridge(inst, dayIdx, 3600);
    const hour = Math.floor((now / 1000 - dayIdx * 86_400) / 3600);
    close = b.prices[Math.max(0, Math.min(b.N, hour))] ?? close;
  }
  const hi = Math.max(open, close) * (1 + Math.abs(gauss(r)) * inst.dailyVol * 0.62);
  const lo = Math.min(open, close) * (1 - Math.abs(gauss(r)) * inst.dailyVol * 0.62);
  return {
    time: dayIdx * 86_400,
    open: round6(open, inst.decimals + 2),
    high: round6(hi, inst.decimals + 2),
    low: round6(lo, inst.decimals + 2),
    close: round6(close, inst.decimals + 2),
    volume: Math.round(inst.baseVolume * (0.55 + r() * 1.1)),
  };
}

export function getCandles(
  symbol: string,
  interval: string,
  limit = 300,
  now = Date.now(),
): Candle[] {
  const inst = getInstrument(symbol);
  if (!inst) return [];
  const step = intervalSeconds(interval);
  const out: Candle[] = [];

  if (step >= 86_400) {
    const perDay = Math.round(step / 86_400);
    const endDay = Math.floor(now / DAY_MS);
    for (let i = limit - 1; i >= 0; i--) {
      const dayIdx = endDay - i * perDay;
      if (perDay === 1) {
        out.push(dailyCandle(inst, dayIdx, now));
      } else {
        const first = dailyCandle(inst, dayIdx * perDay - (perDay - 1), now);
        let high = -Infinity;
        let low = Infinity;
        let vol = 0;
        let close = first.close;
        for (let d = 0; d < perDay; d++) {
          const c = dailyCandle(inst, dayIdx * perDay - (perDay - 1) + d, now);
          high = Math.max(high, c.high);
          low = Math.min(low, c.low);
          vol += c.volume;
          close = c.close;
        }
        out.push({
          time: dayIdx * perDay * 86_400,
          open: first.open,
          high: round6(high, inst.decimals + 2),
          low: round6(low, inst.decimals + 2),
          close,
          volume: Math.round(vol),
        });
      }
    }
    return out;
  }

  const endIdx = Math.floor(now / 1000 / step);
  for (let i = limit - 1; i >= 0; i--) {
    out.push(intradayCandle(inst, endIdx - i, step, now));
  }
  return out;
}

/* ------------------------------ لقطة السوق ------------------------------ */

export interface Snapshot {
  symbol: string;
  nameAr: string;
  nameEn: string;
  type: InstrumentType;
  market: string;
  decimals: number;
  price: number;
  change: number;
  changePct: number;
  high24h: number;
  low24h: number;
  open24h: number;
  volume24h: number;
  quoteVolume24h: number;
  spark: number[];
  updatedAt: number;
}

export function getSnapshot(symbol: string, now = Date.now()): Snapshot | null {
  const inst = getInstrument(symbol);
  if (!inst) return null;
  const candles = getCandles(inst.symbol, "1h", 25, now);
  if (candles.length < 2) return null;
  const price = candles[candles.length - 1].close;
  const ref = candles[candles.length - 25]?.close ?? candles[0].close;
  let high = -Infinity;
  let low = Infinity;
  let vol = 0;
  for (const c of candles.slice(-24)) {
    high = Math.max(high, c.high);
    low = Math.min(low, c.low);
    vol += c.volume;
  }
  return {
    symbol: inst.symbol,
    nameAr: inst.nameAr,
    nameEn: inst.nameEn,
    type: inst.type,
    market: inst.market,
    decimals: inst.decimals,
    price: round6(price, inst.decimals),
    change: round6(price - ref, inst.decimals),
    changePct: ((price - ref) / ref) * 100,
    high24h: round6(high, inst.decimals),
    low24h: round6(low, inst.decimals),
    open24h: round6(ref, inst.decimals),
    volume24h: Math.round(vol),
    quoteVolume24h: Math.round(vol * price),
    spark: candles.slice(-24).map((c) => round6(c.close, inst.decimals)),
    updatedAt: now,
  };
}

export function getAllSnapshots(now = Date.now()): Snapshot[] {
  return INSTRUMENTS.map((i) => getSnapshot(i.symbol, now)).filter(
    (s): s is Snapshot => s !== null,
  );
}

/* ---------------------------- دفتر الأوامر ---------------------------- */

export interface BookLevel {
  price: number;
  size: number;
  total: number;
}

export interface OrderBook {
  symbol: string;
  bids: BookLevel[];
  asks: BookLevel[];
  spread: number;
  spreadPct: number;
  mid: number;
  decimals: number;
}

export function getOrderBook(symbol: string, now = Date.now(), levels = 13): OrderBook | null {
  const inst = getInstrument(symbol);
  if (!inst) return null;
  const bucket = Math.floor(now / 1800);
  const mid = getSnapshot(symbol, now)?.price ?? inst.anchorPrice;
  const tick = Math.max(Math.pow(10, -inst.decimals), mid * 0.00009);
  const rnd = mulberry32(hashStr(`${inst.symbol}:ob:${bucket}`));
  const bids: BookLevel[] = [];
  const asks: BookLevel[] = [];
  let tb = 0;
  let ta = 0;
  for (let i = 0; i < levels; i++) {
    const bp = mid - tick * (i + 1) * (1 + rnd() * 0.5);
    const ap = mid + tick * (i + 1) * (1 + rnd() * 0.5);
    const bs = (inst.baseVolume / 900) * (0.15 + rnd() * 1.5) * (1 + i * 0.07);
    const as = (inst.baseVolume / 900) * (0.15 + rnd() * 1.5) * (1 + i * 0.07);
    tb += bs;
    ta += as;
    bids.push({ price: round6(bp, inst.decimals + 1), size: round6(bs, 3), total: round6(tb, 3) });
    asks.push({ price: round6(ap, inst.decimals + 1), size: round6(as, 3), total: round6(ta, 3) });
  }
  const spread = asks[0].price - bids[0].price;
  return {
    symbol: inst.symbol,
    bids,
    asks,
    spread: round6(spread, inst.decimals + 1),
    spreadPct: (spread / mid) * 100,
    mid: round6(mid, inst.decimals),
    decimals: inst.decimals,
  };
}

/* ------------------------------ شريط الصفقات ----------------------------- */

export interface TapeTrade {
  id: string;
  price: number;
  size: number;
  side: "buy" | "sell";
  time: number;
}

export function getTape(symbol: string, now = Date.now(), count = 26): TapeTrade[] {
  const inst = getInstrument(symbol);
  if (!inst) return [];
  const bucket = Math.floor(now / 1200);
  const rnd = mulberry32(hashStr(`${inst.symbol}:tape:${bucket}`));
  const mid = getSnapshot(symbol, now)?.price ?? inst.anchorPrice;
  const out: TapeTrade[] = [];
  for (let i = 0; i < count; i++) {
    const drift = (rnd() - 0.5) * inst.dailyVol * 0.35 * mid;
    out.push({
      id: `${bucket}-${i}`,
      price: round6(mid + drift, inst.decimals),
      size: round6((inst.baseVolume / 4000) * (0.05 + rnd() * 2.4), 4),
      side: rnd() > 0.5 ? "buy" : "sell",
      time: now - i * (900 + Math.floor(rnd() * 4200)),
    });
  }
  return out;
}

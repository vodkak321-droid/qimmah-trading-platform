/** ثوابت مشتركة بين الخادم والعميل — يجب ألّا تحتوي أي استيراد من next/headers */

export const STRATEGIES = [
  "غير مصنفة",
  "اختراق قمة",
  "اختراق قاع",
  "متوسط متحرك",
  "سكالبينج",
  "تحوط",
  "توزيعات",
  "بيع على المكشوف",
  "متوسطة الأجل",
  "تداول يومي",
];

export const DEFAULT_WATCH = [
  { symbol: "BTC/USDT", note: "الأصل القائد — راقب كسر القمة" },
  { symbol: "ETH/USDT", note: "ارتباط قوي مع البيتكوين" },
  { symbol: "2222.SR", note: "توزيعات أرامكو ربع السنوية" },
  { symbol: "XAU/USD", note: "ملاذ آمن عند التوترات" },
  { symbol: "NVDA", note: "نتائج الأرباح نهاية الشهر" },
  { symbol: "WTI", note: "اجتماع أوبك+ القادم" },
];

export const INDICATOR_LABELS: Record<string, string> = {
  volume: "الحجم",
  ma20: "MA 20",
  ma50: "MA 50",
  ma200: "MA 200",
  ema21: "EMA 21",
};

export const SIDE_AR: Record<string, string> = {
  buy: "شراء",
  sell: "بيع",
};

export const STATUS_AR: Record<string, string> = {
  open: "مفتوحة",
  closed: "مغلقة",
  cancelled: "ملغاة",
};

export const TYPE_AR: Record<string, string> = {
  market: "سوقي",
  limit: "محدد",
  crypto: "عملات رقمية",
  stocks: "أسهم",
  commodities: "سلع",
  fx: "عملات",
  indices: "مؤشرات",
};

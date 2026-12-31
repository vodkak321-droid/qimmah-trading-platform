import Link from "next/link";
import { cn } from "@/lib/cn";
import { compact, nf } from "@/lib/format";
import { getAllSnapshots, INSTRUMENTS, INTERVALS, marketNow } from "@/lib/market";
import { getCurrentUser } from "@/lib/auth";
import TickerTape from "@/components/ticker-tape";
import LiveChartCard from "@/components/live-chart-card";
import MarketsTable from "@/components/markets-table";
import Faq from "@/components/faq";
import Sparkline from "@/components/sparkline";
import { btn, Pill } from "@/components/ui";
import {
  IconBell,
  IconBolt,
  IconBook,
  IconChart,
  IconCheck,
  IconCandles,
  IconChevron,
  IconHistory,
  IconLayers,
  IconShield,
  IconStar,
  Logo,
} from "@/components/icons";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "#markets", label: "الأسواق" },
  { href: "#features", label: "الميزات" },
  { href: "#platform", label: "المنصة" },
  { href: "#faq", label: "الأسئلة الشائعة" },
];

export default async function LandingPage() {
  const user = await getCurrentUser();
  const now = marketNow();
  const snaps = getAllSnapshots(now);
  const gainers = [...snaps].sort((a, b) => b.changePct - a.changePct).slice(0, 3);
  const losers = [...snaps].sort((a, b) => a.changePct - b.changePct).slice(0, 3);
  const totalVol = snaps.reduce((a, s) => a + s.quoteVolume24h, 0);
  const btc = snaps.find((s) => s.symbol === "BTC/USDT");

  return (
    <div className="min-h-screen bg-ink-950">
      {/* الهيدر */}
      <header className="sticky top-0 z-50 border-b border-ink-800/80 bg-ink-950/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-6 px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-gold-500/40 bg-gold-400/10 text-gold-400">
              <Logo width={20} height={20} />
            </span>
            <span className="text-[16px] font-black tracking-tight text-mist-100">
              قِمّة
              <span className="mr-1.5 text-[10px] font-medium tracking-widest text-mist-500">QIMMAH</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className="rounded-lg px-3 py-2 text-[12.5px] font-semibold text-mist-400 transition hover:bg-ink-880 hover:text-mist-100"
              >
                {n.label}
              </a>
            ))}
          </nav>
          <div className="mr-auto flex items-center gap-2">
            {user ? (
              <Link href="/terminal" className={btn.primary}>
                إلى شاشة التداول <IconChevron width={14} height={14} className="rotate-180" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-3.5 py-2 text-[12.5px] font-semibold text-mist-300 transition hover:text-gold-300"
                >
                  تسجيل الدخول
                </Link>
                <Link href="/register" className={btn.primary}>
                  افتح حسابًا مجانيًا
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* البطل */}
      <section className="relative overflow-hidden">
        <div className="grid-bg pointer-events-none absolute inset-0 opacity-70" />
        <div className="pointer-events-none absolute -right-40 -top-32 h-[420px] w-[420px] rounded-full bg-gold-400/[0.09] blur-[120px]" />
        <div className="pointer-events-none absolute -left-24 top-40 h-[380px] w-[380px] rounded-full bg-up-500/[0.07] blur-[120px]" />

        <div className="relative mx-auto grid max-w-[1240px] items-center gap-12 px-5 py-16 lg:grid-cols-[1.02fr_1fr] lg:py-24">
          <div className="animate-rise">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="gold">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold-400 opacity-70" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-gold-400" />
                </span>
                محرك سوق يعمل الآن
              </Pill>
              <Pill tone="steel">{INSTRUMENTS.length} أداة تداول</Pill>
              <Pill tone="neutral">{INTERVALS.length} فترات زمنية</Pill>
            </div>

            <h1 className="mt-6 text-[40px] font-black leading-[1.18] tracking-tight text-mist-100 sm:text-[54px]">
              شارت حقيقي،
              <br />
              <span className="relative inline-block">
                <span className="relative z-10 text-gold-400">واجهة تداول كاملة</span>
                <span className="absolute inset-x-0 bottom-1.5 z-0 h-3 bg-gold-400/20" />
              </span>
              <br />
              وقرارات موثّقة ببياناتك.
            </h1>

            <p className="mt-6 max-w-xl text-[14.5px] leading-[2] text-mist-400">
              قِمّة منصة تداول عربية بشموع لحظية، دفتر أوامر، شريط صفقات، وأمر شراء/بيع يُنشئ صفقة
              حقيقية في حسابك. كل صفقة أو تنبيه أو قائمة متابعة أو إعداد شارت يُحفظ في قاعدة البيانات
              ويبقى لك — تعرضه، تعدّله، وتحذفه متى شئت.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href={user ? "/terminal" : "/register"} className={cn(btn.primary, "px-6 py-3 text-[14px]")}>
                {user ? "افتح شاشة التداول" : "ابدأ التداول الآن"}
                <IconChevron width={15} height={15} className="rotate-180" />
              </Link>
              <Link href="/markets" className={cn(btn.ghost, "px-6 py-3 text-[14px]")}>
                <IconChart width={16} height={16} className="text-gold-400" />
                تصفّح الأسعار الحية
              </Link>
            </div>

            <dl className="mt-10 grid max-w-xl grid-cols-2 gap-x-6 gap-y-5 border-t border-ink-800 pt-7 sm:grid-cols-4">
              {[
                { k: "حجم تداول 24س", v: compact(totalVol) },
                { k: "أدوات معروضة", v: `${INSTRUMENTS.length}` },
                { k: "أسواق مغطاة", v: "5" },
                { k: "زمن التحديث", v: "2 ثانية" },
              ].map((s) => (
                <div key={s.k}>
                  <dt className="text-[10.5px] font-semibold text-mist-500">{s.k}</dt>
                  <dd className="num mt-1 text-[19px] font-semibold text-mist-100">{s.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative">
            <LiveChartCard symbol="BTC/USDT" interval="1h" height={330} />
            <div className="absolute -bottom-6 -right-4 hidden w-[210px] rounded-xl border border-ink-700 bg-ink-880/95 p-3 shadow-2xl backdrop-blur sm:block">
              <p className="text-[10.5px] text-mist-500">أداء المحفظة التجريبية</p>
              <p className="num mt-1 text-[20px] font-bold text-up-400">+18,420.60</p>
              <div className="mt-2">
                <Sparkline
                  values={[100, 104, 101, 108, 112, 109, 116, 121, 118, 126, 131]}
                  up
                  width={180}
                  height={30}
                />
              </div>
              <p className="mt-1 text-[10px] text-mist-500">
                صافي محقق <b className="num text-mist-300">+9.4%</b> خلال 30 يومًا
              </p>
            </div>
            <div className="absolute -left-3 -top-5 hidden w-[178px] rounded-xl border border-ink-700 bg-ink-880/95 p-3 shadow-2xl backdrop-blur md:block">
              <div className="flex items-center justify-between">
                <p className="text-[10.5px] text-mist-500">دفتر الأوامر</p>
                <IconBook width={13} height={13} className="text-gold-400" />
              </div>
              <div className="mt-2 space-y-1">
                {[
                  { p: "+0.04%", s: 78, c: "bg-down-500" },
                  { p: "+0.02%", s: 54, c: "bg-down-500" },
                  { p: "−0.01%", s: 66, c: "bg-up-500" },
                  { p: "−0.03%", s: 88, c: "bg-up-500" },
                ].map((r) => (
                  <div key={r.p} className="flex items-center gap-2">
                    <span className="num w-12 text-[9.5px] text-mist-400">{r.p}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-800">
                      <span className={cn("block h-full rounded-full", r.c)} style={{ width: `${r.s}%` }} />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <TickerTape initial={snaps} />
      </section>

      {/* الرابحون والخاسرون */}
      <section className="mx-auto max-w-[1240px] px-5 py-14">
        <div className="grid gap-4 md:grid-cols-2">
          <Movers title="الأعلى ارتفاعًا" rows={gainers} tone="up" />
          <Movers title="الأعلى انخفاضًا" rows={losers} tone="down" />
        </div>
      </section>

      {/* الأسواق */}
      <section id="markets" className="mx-auto max-w-[1240px] scroll-mt-20 px-5 py-6">
        <SectionHead
          eyebrow="الأسواق الآن"
          title="كل الأدوات في شاشة واحدة"
          desc="كريبتو، أسهم سعودية وأمريكية، معادن وطاقة، عملات، ومؤشرات — بأسعار تتحدث كل خمس ثوانٍ مع مخطط مصغّر لآخر 24 ساعة."
        />
        <MarketsTable initial={snaps} />
      </section>

      {/* الميزات */}
      <section id="features" className="mx-auto max-w-[1240px] scroll-mt-20 px-5 py-20">
        <SectionHead
          eyebrow="لماذا قِمّة"
          title="منصة كاملة، لا مجرد شارت"
          desc="كل ما تحتاجه لتوثيق تداولك وإدارته — مبني على Next.js وPostgreSQL وDrizzle ORM."
        />
        <div className="grid gap-4 md:grid-cols-6">
          <Feature
            span="md:col-span-3"
            icon={<IconCandles width={20} height={20} />}
            title="شارتات احترافية لحظية"
            body="مبنيّة على TradingView Lightweight Charts: شموع يابانية، أعمدة، خطي، ومساحي. سبع فترات زمنية من دقيقة إلى أسبوع، مع مؤشرات MA20/MA50/MA200 وEMA21 والحجم، وخطوط أسعار لصفقاتك المفتوحة مرسومة مباشرة على الشارت."
            extra={
              <div className="mt-4 flex flex-wrap gap-1.5">
                {["شموع", "أعمدة", "خطي", "مساحي", "MA 50", "EMA 21", "الحجم"].map((t) => (
                  <span key={t} className="rounded-md border border-ink-700 bg-ink-900 px-2 py-1 text-[10.5px] text-mist-400">
                    {t}
                  </span>
                ))}
              </div>
            }
          />
          <Feature
            span="md:col-span-3"
            icon={<IconBook width={20} height={20} />}
            title="دفتر أوامر وشريط صفقات"
            body="ثلاثة عشر مستوى من أوامر الشراء والبيع مع أعمقة تراكمية وفارق سعري حي، وشريط آخر الصفقات المنفذة بالوقت والسعر والحجم — يتحدث كل ثانيتين."
            extra={
              <div className="mt-4 space-y-1">
                {btc &&
                  [1.04, 1.02, 1.0, 0.98, 0.96].map((m, i) => (
                    <div key={m} className="flex items-center gap-2 text-[10.5px]">
                      <span className="num w-16 text-mist-500">{nf(btc.price * m, 1)}</span>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-800">
                        <span
                          className={cn("block h-full", i < 2 ? "bg-down-500/70" : "bg-up-500/70")}
                          style={{ width: `${20 + i * 17}%` }}
                        />
                      </span>
                      <span className="num w-12 text-left text-mist-400">{nf(0.4 + i * 0.7, 2)}</span>
                    </div>
                  ))}
              </div>
            }
          />
          <Feature
            span="md:col-span-2"
            icon={<IconHistory width={20} height={20} />}
            title="سجل صفقات كامل"
            body="أنشئ صفقة، عدّل سعر الدخول أو وقف الخسارة، أغلقها بسعر السوق، أو احذفها — مع حساب هامش ورسوم وربح/خسارة تلقائي."
          />
          <Feature
            span="md:col-span-2"
            icon={<IconBell width={20} height={20} />}
            title="تنبيهات أسعار"
            body="حدّد شرط «تجاوز» أو «نزول تحت» لأي سعر. يفحص الخادم التنبيهات مقابل السعر الحي ويؤشّر المحقَّق منها تلقائيًا."
          />
          <Feature
            span="md:col-span-2"
            icon={<IconStar width={20} height={20} />}
            title="قوائم متابعة محفوظة"
            body="أضف أدواتك المفضلة مع ملاحظاتك الخاصة، واحذفها أو رتّبها — تظهر بأسعارها الحية داخل شاشة التداول."
          />
          <Feature
            span="md:col-span-4"
            icon={<IconShield width={20} height={20} />}
            title="حسابات وجلسات حقيقية"
            body="تسجيل ودخول بكلمة مرور مُجزّأة بخوارزمية scrypt، وجلسات مخزّنة في جدول مستقل برمز مُجزّأ وتاريخ انتهاء، وملف تعريف ارتباط HttpOnly. كل استعلام مقيّد بمعرّف المستخدم."
            extra={
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {["users", "sessions", "trades", "alerts"].map((t) => (
                  <code key={t} className="num rounded-md border border-ink-700 bg-ink-900 px-2 py-1.5 text-center text-[10.5px] text-steel-400">
                    {t}
                  </code>
                ))}
              </div>
            }
          />
          <Feature
            span="md:col-span-2"
            icon={<IconLayers width={20} height={20} />}
            title="إعدادات شارت محفوظة"
            body="احفظ الأداة والفترة ونوع الشارت والمؤشرات باسم تختاره، واسترجعها بضغطة — أو اجعل أحدها افتراضيًا."
          />
        </div>
      </section>

      {/* المنصة */}
      <section id="platform" className="relative scroll-mt-20 overflow-hidden border-y border-ink-800 bg-ink-900/60 py-20">
        <div className="dot-bg pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative mx-auto max-w-[1240px] px-5">
          <SectionHead
            eyebrow="داخل المنصة"
            title="شاشة تداول مبنية كما تُبنى المنصات الحقيقية"
            desc="ثلاثة أعمدة: المتابعة وأمر التداول، الشارت وسجل الصفقات، دفتر الأوامر وإحصاءات الجلسة."
            center
          />

          <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
            <div className="space-y-3">
              <MockPanel title="أمر تداول">
                <div className="grid grid-cols-2 gap-1.5">
                  <span className="rounded-md bg-up-500 py-2 text-center text-[11.5px] font-bold text-ink-950">شراء</span>
                  <span className="rounded-md py-2 text-center text-[11.5px] font-bold text-mist-500">بيع</span>
                </div>
                <div className="mt-3 space-y-2">
                  <MockInput label="الكمية" value="0.4200" />
                  <MockInput label="وقف الخسارة" value="61,240" />
                  <MockInput label="جني الأرباح" value="74,900" />
                </div>
                <div className="mt-3 rounded-lg border border-ink-750 bg-ink-900 p-2.5 text-[10.5px]">
                  <div className="flex justify-between">
                    <span className="text-mist-500">الهامش (20x)</span>
                    <span className="num text-mist-200">3,382.40 USDT</span>
                  </div>
                  <div className="mt-1 flex justify-between">
                    <span className="text-mist-500">الرسوم</span>
                    <span className="num text-mist-200">40.59 USDT</span>
                  </div>
                </div>
              </MockPanel>
              <MockPanel title="إحصاءات الجلسة">
                <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                  {[
                    { k: "أعلى 24س", v: btc ? nf(btc.high24h, 2) : "—" },
                    { k: "أدنى 24س", v: btc ? nf(btc.low24h, 2) : "—" },
                    { k: "الحجم", v: btc ? compact(btc.volume24h) : "—" },
                    { k: "القيمة", v: btc ? compact(btc.quoteVolume24h) : "—" },
                  ].map((s) => (
                    <div key={s.k} className="rounded-lg border border-ink-750 bg-ink-900 px-2 py-1.5">
                      <p className="text-mist-500">{s.k}</p>
                      <p className="num mt-0.5 text-mist-200">{s.v}</p>
                    </div>
                  ))}
                </div>
              </MockPanel>
            </div>

            <div className="space-y-3">
              <LiveChartCard symbol="ETH/USDT" interval="15m" height={300} label="ETH/USDT · 15 دقيقة" />
              <MockPanel title="الصفقات المفتوحة">
                <div className="space-y-1.5">
                  {[
                    { s: "BTC/USDT", d: "شراء", q: "0.42", e: "67,648", p: "+1,204.80", up: true },
                    { s: "ETH/USDT", d: "شراء", q: "4.50", e: "2,143", p: "+312.15", up: true },
                    { s: "2222.SR", d: "شراء", q: "320", e: "27.98", p: "−86.40", up: false },
                  ].map((r) => (
                    <div key={r.s} className="flex items-center gap-3 rounded-lg border border-ink-800 bg-ink-900 px-3 py-2 text-[11px]">
                      <span className="font-bold text-mist-100">{r.s}</span>
                      <Pill tone={r.d === "شراء" ? "up" : "down"}>{r.d}</Pill>
                      <span className="num text-mist-400">{r.q}</span>
                      <span className="num text-mist-500">@ {r.e}</span>
                      <span className={cn("num mr-auto font-bold", r.up ? "text-up-400" : "text-down-400")}>{r.p}</span>
                    </div>
                  ))}
                </div>
              </MockPanel>
            </div>
          </div>
        </div>
      </section>

      {/* خطوات */}
      <section className="mx-auto max-w-[1240px] px-5 py-20">
        <SectionHead eyebrow="كيف تبدأ" title="ثلاث خطوات وتكون داخل السوق" center />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              n: "01",
              t: "أنشئ حسابك",
              d: "بريد وكلمة مرور — يُجزّئ الخادم كلمة المرور ويُنشئ جلسة مخزّنة، ويجهّز حسابك بقائمة متابعة وصفقات وتنبيهات بداية.",
            },
            {
              n: "02",
              t: "اختر أداتك وافتح الشارت",
              d: "٢٦ أداة بين كريبتو وأسهم وسلع وعملات ومؤشرات. بدّل الفترة الزمنية ونوع الشارت والمؤشرات، واحفظ الإعداد باسمك.",
            },
            {
              n: "03",
              t: "نفّذ وأدر صفقاتك",
              d: "أمر شراء أو بيع يحجز الهامش من رصيدك، ثم راقب الربح والخسارة لحظيًا في السجل، وأغلق أو عدّل أو احذف متى شئت.",
            },
          ].map((s) => (
            <div key={s.n} className="group relative rounded-2xl border border-ink-700/80 bg-ink-880 p-6 transition hover:border-gold-500/40">
              <span className="num text-[40px] font-black leading-none text-ink-700 transition group-hover:text-gold-500/50">
                {s.n}
              </span>
              <h3 className="mt-3 text-[16px] font-black text-mist-100">{s.t}</h3>
              <p className="mt-2 text-[12.5px] leading-[1.95] text-mist-400">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* الأسئلة */}
      <section id="faq" className="mx-auto max-w-[1240px] scroll-mt-20 px-5 py-14">
        <SectionHead eyebrow="أسئلة متكررة" title="كل ما تريد معرفته عن المنصة" center />
        <div className="mt-10">
          <Faq />
        </div>
      </section>

      {/* دعوة أخيرة */}
      <section className="mx-auto max-w-[1240px] px-5 pb-20">
        <div className="relative overflow-hidden rounded-2xl border border-gold-500/25 bg-gradient-to-l from-ink-880 via-ink-850 to-ink-900 px-6 py-14 text-center">
          <div className="pointer-events-none absolute inset-0 opacity-30">
            <div className="absolute right-1/4 top-0 h-40 w-40 rounded-full bg-gold-400/20 blur-[80px]" />
            <div className="absolute bottom-0 left-1/4 h-40 w-40 rounded-full bg-up-500/15 blur-[80px]" />
          </div>
          <div className="relative">
            <h2 className="text-[30px] font-black leading-tight text-mist-100 sm:text-[36px]">
              السوق لا ينتظر — <span className="text-gold-400">افتح حسابك الآن</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[13.5px] leading-[2] text-mist-400">
              رصيد تجريبي 250,000 {`USDT`}، ورافعة حتى 100x، وكل الأدوات متاحة فورًا. أو ادخل مباشرة
              بالحساب التجريبي الجاهز.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link href={user ? "/terminal" : "/register"} className={cn(btn.primary, "px-7 py-3 text-[14px]")}>
                {user ? "متابعة إلى المنصة" : "إنشاء حساب مجاني"}
              </Link>
              <Link href="/login" className={cn(btn.ghost, "px-7 py-3 text-[14px]")}>
                <IconBolt width={16} height={16} className="text-gold-400" />
                تجربة فورية
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11.5px] text-mist-500">
              {["بدون بطاقة ائتمانية", "بيانات محفوظة في حسابك", "إلغاء وحذف في أي وقت"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <IconCheck width={13} height={13} className="text-up-400" /> {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* الفوتر */}
      <footer className="border-t border-ink-800 bg-ink-900">
        <div className="mx-auto grid max-w-[1240px] gap-8 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-lg border border-gold-500/40 bg-gold-400/10 text-gold-400">
                <Logo width={20} height={20} />
              </span>
              <span className="text-[15px] font-black text-mist-100">قِمّة</span>
            </div>
            <p className="mt-4 max-w-sm text-[12px] leading-[1.95] text-mist-500">
              منصة تداول محاكاة بواجهة عربية كاملة وبيانات سوق مولّدة بمحرك حتمي. ليست توصية استثمارية
              ولا تتعامل بأموال حقيقية.
            </p>
          </div>
          {[
            { t: "المنصة", l: [["شاشة التداول", "/terminal"], ["الأسواق", "/markets"], ["المحفظة", "/portfolio"]] },
            { t: "إدارة الحساب", l: [["الصفقات", "/trades"], ["قائمة المتابعة", "/watchlist"], ["التنبيهات", "/alerts"]] },
            { t: "الحساب", l: [["تسجيل الدخول", "/login"], ["حساب جديد", "/register"], ["إعدادات الشارت", "/layouts"]] },
          ].map((col) => (
            <div key={col.t}>
              <h4 className="text-[12px] font-black text-mist-200">{col.t}</h4>
              <ul className="mt-3 space-y-2">
                {col.l.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href} className="text-[12px] text-mist-500 transition hover:text-gold-300">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-ink-800 px-5 py-4">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-mist-500">
            <span>
              © {new Date().getFullYear()} قِمّة — Next.js · PostgreSQL · Drizzle ORM · Lightweight Charts
            </span>
            <a
              href="https://github.com/vodkak321-droid/qimmah-trading-platform/archive/refs/heads/main.zip"
              download
              className="inline-flex items-center gap-1.5 rounded-md border border-gold-500/40 bg-gold-400/10 px-2.5 py-1 font-bold text-gold-300 transition hover:bg-gold-400/20"
            >
              تنزيل الكود (ZIP)
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function SectionHead({
  eyebrow,
  title,
  desc,
  center,
}: {
  eyebrow: string;
  title: string;
  desc?: string;
  center?: boolean;
}) {
  return (
    <div className={cn("mb-8", center && "mx-auto max-w-2xl text-center")}>
      <span className={cn("inline-flex items-center gap-2 text-[11px] font-black tracking-wide text-gold-400", !center && "")}>
        <span className="h-px w-6 bg-gold-500/60" />
        {eyebrow}
      </span>
      <h2 className="mt-3 text-[27px] font-black leading-snug tracking-tight text-mist-100 sm:text-[32px]">
        {title}
      </h2>
      {desc && <p className="mt-3 text-[13.5px] leading-[1.95] text-mist-400">{desc}</p>}
    </div>
  );
}

function Movers({
  title,
  rows,
  tone,
}: {
  title: string;
  rows: ReturnType<typeof getAllSnapshots>;
  tone: "up" | "down";
}) {
  return (
    <div className="rounded-xl border border-ink-700/80 bg-ink-880 p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className={cn("h-3.5 w-[3px] rounded-full", tone === "up" ? "bg-up-500" : "bg-down-500")} />
        <h3 className="text-[12.5px] font-bold text-mist-100">{title}</h3>
        <span className="mr-auto text-[10.5px] text-mist-500">آخر 24 ساعة</span>
      </div>
      <div className="space-y-2">
        {rows.map((s) => (
          <Link
            key={s.symbol}
            href={`/terminal?symbol=${encodeURIComponent(s.symbol)}`}
            className="flex items-center gap-3 rounded-lg border border-ink-800 bg-ink-900 px-3 py-2 transition hover:border-gold-500/40"
          >
            <span className="grid h-8 w-8 place-items-center rounded-md border border-ink-700 bg-ink-850 text-[10px] font-black text-mist-300">
              {s.symbol.split("/")[0].replace(".SR", "").slice(0, 3)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[12.5px] font-bold text-mist-100">{s.symbol}</span>
              <span className="block truncate text-[10.5px] text-mist-500">{s.nameAr}</span>
            </span>
            <Sparkline values={s.spark} up={tone === "up"} width={64} height={22} />
            <span className="w-[92px] text-left">
              <span className="num block text-[12.5px] font-semibold text-mist-100">
                {nf(s.price, s.decimals)}
              </span>
              <span className={cn("num block text-[10.5px] font-bold", tone === "up" ? "text-up-400" : "text-down-400")}>
                {tone === "up" ? "+" : "−"}
                {nf(Math.abs(s.changePct), 2)}%
              </span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function Feature({
  icon,
  title,
  body,
  span,
  extra,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  span: string;
  extra?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-ink-700/80 bg-ink-880 p-6 transition hover:border-gold-500/35",
        span,
      )}
    >
      <div className="pointer-events-none absolute -left-16 -top-16 h-40 w-40 rounded-full bg-gold-400/[0.06] opacity-0 blur-3xl transition group-hover:opacity-100" />
      <span className="relative grid h-11 w-11 place-items-center rounded-xl border border-ink-700 bg-ink-850 text-gold-400">
        {icon}
      </span>
      <h3 className="relative mt-4 text-[16px] font-black text-mist-100">{title}</h3>
      <p className="relative mt-2 text-[12.5px] leading-[1.95] text-mist-400">{body}</p>
      {extra && <div className="relative">{extra}</div>}
    </div>
  );
}

function MockPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-ink-700/80 bg-ink-880 p-3.5">
      <h4 className="mb-3 flex items-center gap-2 text-[12px] font-bold text-mist-100">
        <span className="h-3 w-[3px] rounded-full bg-gold-400" />
        {title}
      </h4>
      {children}
    </div>
  );
}

function MockInput({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="mb-1 text-[10px] font-bold text-mist-500">{label}</p>
      <p className="num rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 text-[11.5px] text-mist-200">
        {value}
      </p>
    </div>
  );
}

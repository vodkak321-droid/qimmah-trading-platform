"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

const FAQS = [
  {
    q: "هل الأسعار المعروضة حقيقية؟",
    a: "المنصة تعمل بمحرك سوق حتمي (Deterministic Market Engine) يولّد شموع OHLCV متسلسلة زمنيًا لكل أداة: عمود فقري يومي للاتجاهات العامة، وجسر براوني (Brownian Bridge) داخل اليوم يمنح الشموع سلوكًا واقعيًا. كل شمعة تُحسب من بذرة ثابتة وفهرس زمني، فتتطابق النتائج بين كل المستخدمين وتتطور مع الوقت الحقيقي — تمامًا كتغذية سوق حية، دون الحاجة إلى مزوّد بيانات خارجي.",
  },
  {
    q: "أين تُحفظ بياناتي؟",
    a: "في قاعدة بيانات PostgreSQL عبر Drizzle ORM: الحساب، الجلسات، الصفقات، قوائم المتابعة، التنبيهات، وإعدادات الشارت المحفوظة. كل سجل مرتبط بمعرّف المستخدم ولا يمكن لأي مستخدم قراءة أو تعديل سجلات غيره.",
  },
  {
    q: "كيف يعمل الرصيد والهامش؟",
    a: "عند فتح صفقة يُحجز هامش = القيمة الاسمية ÷ الرافعة من رصيدك المتاح. وعند الإغلاق يعود الهامز ويضاف أو يُخصم صافي الربح/الخسارة بعد الرسوم (0.06%). حذف صفقة مفتوحة يردّ هامشها، وحذف صفقة مغلقة يعكس أثرها بالكامل.",
  },
  {
    q: "هل التنبيهات تعمل تلقائيًا؟",
    a: "نعم. في كل مرة تفتح فيها صفحة محمية أو تستدعي واجهة التنبيهات، يقارن الخادم السعر الحي بهدف كل تنبيه نشط، ويؤشّر التنبيهات المحققة كمنتهية ويسجّلها في سجل النشاط.",
  },
  {
    q: "هل هذه منصة تداول حقيقية بأموال حقيقية؟",
    a: "لا. قِمّة بيئة تداول محاكاة كاملة الواجهة والبيانات، مبنية لأغراض العرض والتعلّم. لا توجد أي أموال حقيقية ولا توصية استثمارية.",
  },
];

export default function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="mx-auto max-w-3xl divide-y divide-ink-800 overflow-hidden rounded-2xl border border-ink-700/80 bg-ink-880">
      {FAQS.map((f, i) => (
        <div key={f.q}>
          <button
            type="button"
            onClick={() => setOpen(open === i ? null : i)}
            className="flex w-full items-center gap-3 px-5 py-4 text-right transition hover:bg-ink-850"
          >
            <span
              className={cn(
                "grid h-6 w-6 shrink-0 place-items-center rounded-md border text-[13px] font-bold transition",
                open === i
                  ? "border-gold-500/50 bg-gold-400/15 text-gold-300"
                  : "border-ink-700 text-mist-500",
              )}
            >
              {open === i ? "−" : "+"}
            </span>
            <span className="flex-1 text-[13.5px] font-bold text-mist-100">{f.q}</span>
          </button>
          <div
            className={cn(
              "grid transition-all duration-300",
              open === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
            )}
          >
            <div className="overflow-hidden">
              <p className="px-5 pb-5 pr-14 text-[12.5px] leading-[1.9] text-mist-400">{f.a}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

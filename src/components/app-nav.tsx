"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { initials, nf } from "@/lib/format";
import {
  IconBell,
  IconChart,
  IconCandles,
  IconGlobe,
  IconLayers,
  IconLogout,
  IconMenu,
  IconStar,
  IconWallet,
  IconX,
  Logo,
} from "@/components/icons";

const LINKS = [
  { href: "/terminal", label: "شاشة التداول", icon: IconChart },
  { href: "/markets", label: "الأسواق", icon: IconGlobe },
  { href: "/portfolio", label: "المحفظة", icon: IconWallet },
  { href: "/trades", label: "الصفقات", icon: IconCandles },
  { href: "/watchlist", label: "المتابعة", icon: IconStar },
  { href: "/alerts", label: "التنبيهات", icon: IconBell },
  { href: "/layouts", label: "إعدادات الشارت", icon: IconLayers },
];

export default function AppNav({
  user,
  alertsCount = 0,
}: {
  user: { name: string; email: string; cash: number; currency: string } | null;
  alertsCount?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [clock, setClock] = useState("--:--:--");

  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const t = window.setInterval(
      () => setClock(new Date().toLocaleTimeString("en-GB", { hour12: false })),
      1000,
    );
    return () => window.clearInterval(t);
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-ink-800 bg-ink-950/92 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-4">
        <Link href={user ? "/terminal" : "/"} className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-gold-500/40 bg-gold-400/10 text-gold-400">
            <Logo width={19} height={19} />
          </span>
          <span className="text-[15px] font-black tracking-tight text-mist-100">
            قِمّة
            <span className="mr-1.5 text-[10px] font-medium text-mist-500">QIMMAH</span>
          </span>
        </Link>

        <nav className="mx-2 hidden items-center gap-0.5 lg:flex">
          {LINKS.map((l) => {
            const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
            const Icon = l.icon;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "relative flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[12px] font-semibold transition",
                  active
                    ? "bg-ink-850 text-gold-300"
                    : "text-mist-400 hover:bg-ink-880 hover:text-mist-100",
                )}
              >
                <Icon width={15} height={15} />
                {l.label}
                {l.href === "/alerts" && alertsCount > 0 && (
                  <span className="num absolute -top-0.5 left-0 grid h-4 min-w-4 place-items-center rounded-full bg-down-500 px-1 text-[9px] font-bold text-white">
                    {alertsCount}
                  </span>
                )}
                {active && <span className="absolute inset-x-3 -bottom-[9px] h-[2px] rounded-full bg-gold-400" />}
              </Link>
            );
          })}
        </nav>

        <div className="mr-auto flex items-center gap-2">
          <span className="num hidden rounded-md border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-mist-400 md:inline">
            {clock} <span className="text-mist-500">GMT+3</span>
          </span>
          {user ? (
            <>
              <div className="hidden items-center gap-2 rounded-lg border border-ink-700 bg-ink-900 px-3 py-1.5 sm:flex">
                <span className="text-[10.5px] text-mist-500">المتاح</span>
                <span className="num text-[12.5px] font-bold text-gold-300">
                  {nf(user.cash, 2)} <span className="text-[10px] text-mist-500">{user.currency}</span>
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-900 py-1 pr-1 pl-2.5">
                <span className="grid h-7 w-7 place-items-center rounded-md bg-gradient-to-br from-gold-400 to-gold-600 text-[11px] font-black text-ink-950">
                  {initials(user.name)}
                </span>
                <span className="hidden max-w-[110px] truncate text-[12px] font-bold text-mist-200 md:block">
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-md p-1 text-mist-500 transition hover:bg-down-500/15 hover:text-down-400"
                  title="تسجيل الخروج"
                >
                  <IconLogout width={15} height={15} />
                </button>
              </div>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-[12px] font-semibold text-mist-300 transition hover:text-gold-300"
              >
                دخول
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-gold-400 px-3.5 py-2 text-[12px] font-bold text-ink-950 transition hover:bg-gold-300"
              >
                افتح حسابًا
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="rounded-lg border border-ink-700 bg-ink-900 p-2 text-mist-300 lg:hidden"
          >
            {open ? <IconX width={16} height={16} /> : <IconMenu width={16} height={16} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-ink-800 bg-ink-900 px-3 py-3 lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {LINKS.map((l) => {
              const Icon = l.icon;
              const active = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-2.5 text-[12px] font-semibold",
                    active
                      ? "border-gold-500/40 bg-gold-400/10 text-gold-300"
                      : "border-ink-700 bg-ink-850 text-mist-300",
                  )}
                >
                  <Icon width={15} height={15} />
                  {l.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}

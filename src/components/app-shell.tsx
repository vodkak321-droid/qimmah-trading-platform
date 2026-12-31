import type { ReactNode } from "react";
import Link from "next/link";
import { db } from "@/db";
import { alerts } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { num } from "@/lib/format";
import AppNav from "@/components/app-nav";
import { Logo } from "@/components/icons";

export default async function AppShell({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  let alertsCount = 0;
  if (user) {
    const rows = await db
      .select({ id: alerts.id })
      .from(alerts)
      .where(and(eq(alerts.userId, user.id), eq(alerts.active, true)));
    alertsCount = rows.length;
  }

  return (
    <div className="flex min-h-screen flex-col bg-ink-950">
      <AppNav
        user={
          user
            ? { name: user.name, email: user.email, cash: num(user.cashBalance), currency: user.baseCurrency }
            : null
        }
        alertsCount={alertsCount}
      />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-ink-800 bg-ink-900">
        <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-3 px-4 py-5 text-[11.5px] text-mist-500 md:flex-row">
          <div className="flex items-center gap-2">
            <span className="text-gold-400">
              <Logo width={16} height={16} />
            </span>
            <span>
              قِمّة — منصة تداول تجريبية. الأسعار مولّدة بمحرك سوق حتمي ولا تمثل توصية استثمارية.
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/markets" className="transition hover:text-gold-300">
              الأسواق
            </Link>
            <Link href="/terminal" className="transition hover:text-gold-300">
              شاشة التداول
            </Link>
            <span className="num">© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

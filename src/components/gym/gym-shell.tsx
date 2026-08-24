"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GYM_NAV_ITEMS } from "@/lib/gym/nav-config";
import type { GymContext } from "@/lib/gym/types";

interface GymShellProps {
  context: GymContext;
  children: React.ReactNode;
}

export function GymShell({ context, children }: GymShellProps) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
      <aside className="w-64 border-r border-[var(--color-border)] p-4 flex flex-col gap-1">
        <div className="mb-6">
          <div className="text-xs uppercase tracking-wider text-[var(--color-muted)]">Academia</div>
          <div className="text-lg font-semibold truncate">{context.gym.name}</div>
        </div>
        <nav className="flex flex-col gap-1">
          {GYM_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition " +
                  (active
                    ? "bg-[var(--color-bg2)] text-[var(--color-text)]"
                    : "text-[var(--color-muted)] hover:bg-[var(--color-bg2)] hover:text-[var(--color-text)]")
                }
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { NAV_ITEMS } from "@/lib/navigation";
import { UserBox } from "./UserBox";

export function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={clsx(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              active
                ? "bg-gold-soft text-gold"
                : "text-muted hover:bg-surface-2 hover:text-fg"
            )}
          >
            <Icon size={18} strokeWidth={1.75} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Brand() {
  return (
    <div className="flex items-center gap-2">
      <span className="grid h-8 w-8 place-items-center rounded-md border border-gold/40 text-sm font-semibold text-gold">
        DCV
      </span>
      <div className="leading-tight">
        <p className="text-sm font-semibold">Sports Analytics</p>
        <p className="text-[11px] text-muted">Inteligencia deportiva</p>
      </div>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 flex-col gap-8 border-r border-border bg-surface p-5 lg:flex">
      <Brand />
      <NavLinks />
      <UserBox />
    </aside>
  );
}

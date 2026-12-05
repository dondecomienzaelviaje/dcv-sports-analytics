import Link from "next/link";
import clsx from "clsx";

const TABS = [
  { key: "historial", label: "Historial", href: "/partidos" },
  { key: "mis-partidos", label: "Mis partidos y cuotas", href: "/partidos/mis-partidos" },
] as const;

export function PartidosTabs({ active }: { active: "historial" | "mis-partidos" }) {
  return (
    <nav className="mb-6 flex gap-2 border-b border-border">
      {TABS.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          className={clsx(
            "-mb-px border-b-2 px-3 py-2 text-sm transition-colors",
            t.key === active
              ? "border-gold text-gold"
              : "border-transparent text-muted hover:text-fg"
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
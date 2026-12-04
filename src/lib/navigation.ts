import {
  LayoutDashboard, CalendarDays, BrainCircuit, Percent,
  TrendingUp, Layers, Wallet, History, Settings, type LucideIcon,
} from "lucide-react";

export type NavItem = { label: string; href: string; icon: LucideIcon };

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Partidos", href: "/partidos", icon: CalendarDays },
  { label: "Análisis IA", href: "/analisis-ia", icon: BrainCircuit },
  { label: "Probabilidades", href: "/probabilidades", icon: Percent },
  { label: "Value Bets", href: "/value-bets", icon: TrendingUp },
  { label: "Compound Challenge", href: "/compound-challenge", icon: Layers },
  { label: "Mi banca", href: "/mi-banca", icon: Wallet },
  { label: "Historial", href: "/historial", icon: History },
  { label: "Configuración", href: "/configuracion", icon: Settings },
];

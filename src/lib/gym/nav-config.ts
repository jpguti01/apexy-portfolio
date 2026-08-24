import { Printer, Settings, TrendingUp, UserCog, Users } from "lucide-react";
import type { ComponentType } from "react";

export interface GymNavItem {
  href: string;
  label: string;
  iconName: string;
  icon: ComponentType<{ className?: string }>;
}

export const GYM_NAV_ITEMS: GymNavItem[] = [
  { href: "/gym/membros", label: "Membros", iconName: "users", icon: Users },
  { href: "/gym/retencao", label: "Retencao", iconName: "trending-up", icon: TrendingUp },
  { href: "/gym/personals", label: "Personals", iconName: "user-cog", icon: UserCog },
  { href: "/gym/impressao", label: "Impressao", iconName: "printer", icon: Printer },
  { href: "/gym/configuracoes", label: "Configuracoes", iconName: "settings", icon: Settings },
];

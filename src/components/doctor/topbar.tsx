"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, ChevronRight, ExternalLink, Globe2, LogOut, Search, Settings, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getNavItemByPath } from "@/lib/doctor/nav-config";
import { doctorNavKeyForHref } from "@/lib/doctor/nav-i18n";
import { getSpecialistAppConfig } from "@/lib/doctor/specialist-apps";
import { ThemeToggleButton } from "@/components/theme/theme-toggle-button";
import { AccentToggleButton } from "@/components/theme/accent-toggle-button";
import { HelpMenu } from "@/components/help/help-menu";
import { TrustTierMedal } from "@/components/trust/trust-tier-medal";
import { RewardsPill } from "@/components/rewards/rewards-pill";
import { ApprovalsBell } from "./approvals-bell";
import type { Tier } from "@/lib/trust/types";

interface Props {
  profile: { name: string; role: string; avatar_url: string | null; specialty: string | null };
  appLabel: string;
  roleLabel: string;
  onOpenPalette: () => void;
  trustTier?: Tier;
  doctorId?: string | null;
  publicProfileHref?: string | null;
}

export function DoctorTopbar({ profile, appLabel, roleLabel, onOpenPalette, trustTier, doctorId, publicProfileHref }: Props) {
  const t = useTranslations("doctor");
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    setIsMac(typeof navigator !== "undefined" && /Mac/i.test(navigator.platform));
  }, []);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    if (menuOpen) window.addEventListener("mousedown", onClickOutside);
    return () => window.removeEventListener("mousedown", onClickOutside);
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  const navItem = getNavItemByPath(pathname);
  const navItemKey = navItem ? doctorNavKeyForHref(navItem.href) : null;
  const appKind = getSpecialistAppConfig(profile.specialty).kind;
  const localizedAppLabel = t(`shell.apps.${appKind}`);
  const localizedRoleLabel = t(`shell.roles.${appKind}`);
  const initials = profile.name.split(" ").slice(0, 2).map((n) => n[0]).join("").toUpperCase();
  const publicProfileMenuHref = publicProfileHref ?? "/preferencias/perfil/marketplace";

  return (
    <header className="material-bar sticky top-0 z-30 flex h-14 items-center gap-4 rounded-none border-x-0 border-t-0 px-6">
      <nav className="flex min-w-0 items-center gap-2 text-sm">
        <span className="truncate text-text-muted">{localizedAppLabel || appLabel}</span>
        {navItem && (
          <>
            <ChevronRight size={13} className="flex-shrink-0 text-text-muted/50" />
            <Link href={navItem.href} aria-current="page" className="truncate font-medium text-text-primary transition-colors hover:text-brand-primary">
              {navItemKey ? t(`nav.items.${navItemKey}`) : navItem.label}
            </Link>
          </>
        )}
      </nav>

      <div className="flex-1" />

      <button
        onClick={onOpenPalette}
        className="apple-quiet-button hidden items-center gap-2 px-3 py-1.5 text-xs text-text-muted md:flex"
        aria-label={t("topbar.open_command_palette")}
      >
        <Search size={13} />
        <span>{t("topbar.search_placeholder")}</span>
        <kbd className="ml-2 rounded border border-[var(--color-border)] bg-[var(--material-control)] px-1.5 py-0.5 text-[10px]">
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>

      <button
        onClick={onOpenPalette}
        className="apple-quiet-button flex h-9 w-9 items-center justify-center md:hidden"
        aria-label={t("topbar.search")}
      >
        <Search size={15} />
      </button>

      <RewardsPill />
      <AccentToggleButton />
      <ThemeToggleButton />

      <div className="lg:hidden">
        <HelpMenu portal="doctor" userName={profile.name} variant="icon-only" />
      </div>

      {doctorId ? (
        <ApprovalsBell doctorId={doctorId} />
      ) : (
        <button
          className="apple-quiet-button relative flex h-9 w-9 items-center justify-center text-text-muted"
          aria-label={t("topbar.notifications")}
          title={t("topbar.notifications_soon")}
        >
          <Bell size={15} />
        </button>
      )}

      {trustTier && trustTier !== "unranked" && (
        <TrustTierMedal tier={trustTier} size="sm" />
      )}

      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setMenuOpen((o) => !o)}
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--color-border-mid)] bg-[var(--material-control)] transition-all hover:border-[var(--color-border-mid)]"
          aria-label={t("topbar.profile_menu")}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
        >
          {profile.avatar_url ? (

            <img src={profile.avatar_url} alt={profile.name} className="h-full w-full object-cover" />
          ) : (
            <span className="text-xs font-bold text-text-primary">{initials}</span>
          )}
        </button>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.12 }}
              role="menu"
              className="material-bar absolute right-0 top-full mt-2 w-60 overflow-hidden rounded-2xl"
            >
              <div className="flex items-center gap-3 border-b border-[var(--color-border)] px-4 py-3">
                <div className="size-10 flex-shrink-0 overflow-hidden rounded-full border border-[var(--color-border-mid)] bg-[var(--material-control)]">
                  {profile.avatar_url ? (

                    <img src={profile.avatar_url} alt={profile.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-xs font-bold text-text-primary">{initials}</div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-text-primary">{profile.name}</p>
                  <p className="text-xs text-text-muted">{localizedRoleLabel || roleLabel}</p>
                </div>
              </div>
              <nav className="py-1">
                <Link href="/preferencias/perfil/identidade" role="menuitem" onClick={() => setMenuOpen(false)} className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-text-muted transition-colors hover:bg-[var(--material-control)] hover:text-text-primary">
                  <User size={14} />{t("profile_menu.my_profile")}
                </Link>
                <Link href={publicProfileMenuHref} role="menuitem" onClick={() => setMenuOpen(false)} className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-text-muted transition-colors hover:bg-[var(--material-control)] hover:text-text-primary">
                  <Globe2 size={14} />
                  <span className="flex-1">{publicProfileHref ? t("profile_menu.public_profile") : t("profile_menu.marketplace_setup")}</span>
                  {publicProfileHref && <ExternalLink size={12} className="text-text-faint" aria-hidden />}
                </Link>
                <Link href="/preferencias" role="menuitem" onClick={() => setMenuOpen(false)} className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-text-muted transition-colors hover:bg-[var(--material-control)] hover:text-text-primary">
                  <Settings size={14} />{t("profile_menu.settings")}
                </Link>
              </nav>
              <div className="border-t border-[var(--color-border)] py-1">
                <button type="button" role="menuitem" onClick={signOut} className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-text-muted transition-colors hover:bg-danger/5 hover:text-danger">
                  <LogOut size={14} />{t("profile_menu.sign_out")}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

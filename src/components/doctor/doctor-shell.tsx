"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DoctorSidebar } from "./sidebar";
import { DoctorTopbar } from "./topbar";
import { DoctorMobileNav } from "./mobile-nav";
import { DoctorMobileActionRail } from "./mobile-action-rail";
import { CommandPalette } from "./command-palette";
import { getNavItemsForSpecialty } from "@/lib/doctor/nav-config";
import { getSpecialistAppConfig } from "@/lib/doctor/specialist-apps";
import { useChordShortcuts, useSingleShortcut } from "@/hooks/use-keyboard-shortcuts";
import { ToastProvider } from "@/components/ui/toast";
import { ClaimNotificationListener } from "./claim-notification-listener";
import { startRouteProgressForHref } from "@/components/nav/route-progress-bar";
import { cn } from "@/lib/utils";

import type { Tier } from "@/lib/trust/types";
import type { Tier as PlanTier } from "@/lib/tiers";

interface DoctorShellProps {
  profile: { name: string; role: string; avatar_url: string | null; specialty: string | null; trustTier?: Tier; tier?: PlanTier };
  doctorId?: string | null;
  publicProfileHref?: string | null;
  children: React.ReactNode;
}

export function DoctorShell({ profile, doctorId, publicProfileHref, children }: DoctorShellProps) {
  const router = useRouter();
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const collapsed = !sidebarExpanded;
  const [paletteOpen, setPaletteOpen] = useState(false);
  const appConfig = useMemo(() => getSpecialistAppConfig(profile.specialty), [profile.specialty]);

  const openPalette = useCallback(() => setPaletteOpen(true), []);
  const closePalette = useCallback(() => setPaletteOpen(false), []);

  useSingleShortcut({ combo: "mod+k", handler: openPalette });

  const chords = useMemo(
    () => getNavItemsForSpecialty(profile.specialty)
      .filter((n) => n.shortcut)
      .map((n) => ({
        sequence: n.shortcut!,
        handler: () => {
          startRouteProgressForHref(n.href);
          router.push(n.href);
        },
      })),
    [router, profile.specialty]
  );
  useChordShortcuts(chords);

  return (
    <ToastProvider>
      <div className="flex min-h-screen overflow-x-clip bg-background">
        <div data-design="2.0" className="contents">
          <DoctorSidebar
            name={profile.name}
            specialty={profile.specialty}
            collapsed={collapsed}
            onExpand={() => setSidebarExpanded(true)}
            onCollapse={() => setSidebarExpanded(false)}
            tier={profile.tier}
          />
        </div>
        <div
          className={cn(
            "flex min-h-screen min-w-0 flex-1 flex-col transition-[margin-left] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
            collapsed ? "lg:ml-16" : "lg:ml-60",
          )}
        >
          <div data-design="2.0" className="contents">
            <DoctorTopbar
              profile={profile}
              appLabel={appConfig.appLabel}
              roleLabel={appConfig.roleLabel}
              onOpenPalette={openPalette}
              trustTier={profile.trustTier}
              doctorId={doctorId}
              publicProfileHref={publicProfileHref}
            />
          </div>
          <main className="min-w-0 flex-1 overflow-x-clip px-4 pb-28 pt-4 sm:px-6 lg:px-8 lg:py-8">
            <div data-design="2.0" className="contents">
              <DoctorMobileActionRail specialty={profile.specialty} onOpenPalette={openPalette} />
            </div>
            <div className="mt-5 lg:mt-0">{children}</div>
          </main>
        </div>
        <DoctorMobileNav specialty={profile.specialty} />
        <CommandPalette specialty={profile.specialty} open={paletteOpen} onClose={closePalette} />
        {doctorId && <ClaimNotificationListener doctorId={doctorId} />}
      </div>
    </ToastProvider>
  );
}

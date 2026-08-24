import { requirePortal } from "@/lib/auth/require";
import { AdminSidebar } from "@/components/admin/sidebar";
import { fetchSidebarCounts } from "@/lib/admin/sidebar-counts";
import { AdminChatShortcut } from "@/components/apex/admin-chat-shortcut";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Somente admin.
  const { profile } = await requirePortal("admin");
  const counts = await fetchSidebarCounts();

  return (
    <div className="flex min-h-screen bg-background">
      <AdminSidebar
        profile={{ name: profile.name, role: profile.role, avatar_url: profile.avatar_url }}
        counts={counts}
      />
      <main className="ml-64 min-h-screen flex-1 p-8">{children}</main>
      <AdminChatShortcut />
    </div>
  );
}

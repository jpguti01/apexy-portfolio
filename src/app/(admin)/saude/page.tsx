// src/app/(admin)/saude/page.tsx
import { CockpitHeader } from "./components/cockpit-header";
import { AlertsSection } from "./components/alerts-section";
import { PulseSection } from "./components/pulse-section";
import { ChatCockpit } from "./components/chat-cockpit";
import { TimelineSection } from "./components/timeline-section";
import { fetchAlerts } from "./data/fetch-alerts";
import { fetchPulse } from "./data/fetch-pulse";
import { fetchTimeline } from "./data/fetch-timeline";

export const dynamic = "force-dynamic";

export default async function CockpitPage() {
  const [alerts, pulse, timeline] = await Promise.all([
    fetchAlerts(),
    fetchPulse(),
    fetchTimeline(),
  ]);

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <CockpitHeader alertsCount={alerts.length} pulse={pulse} />
      <AlertsSection alerts={alerts} />
      <PulseSection pulse={pulse} />
      <ChatCockpit />
      <TimelineSection events={timeline} />
    </div>
  );
}

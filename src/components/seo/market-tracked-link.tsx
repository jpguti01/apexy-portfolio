"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { trackEvent, type ApexyEventName } from "@/lib/analytics/events";

type LinkProps = ComponentProps<typeof Link>;

type MarketLinkAnalytics = {
  market: string;
  route: string;
  intent: string;
  placement: string;
  label: string;
};

type MarketTrackedLinkProps = LinkProps & {
  analytics: MarketLinkAnalytics;
  eventName?: ApexyEventName;
};

export function MarketTrackedLink({
  analytics,
  eventName = "seo_market_cta_clicked",
  onClick,
  ...props
}: MarketTrackedLinkProps) {
  return (
    <Link
      {...props}
      onClick={(event) => {
        trackEvent(eventName, {
          market: analytics.market,
          route: analytics.route,
          intent: analytics.intent,
          placement: analytics.placement,
          label: analytics.label,
          href: typeof props.href === "string" ? props.href : undefined,
        });
        onClick?.(event);
      }}
    />
  );
}

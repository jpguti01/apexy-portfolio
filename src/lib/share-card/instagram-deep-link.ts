export type Platform = "ios" | "android" | "desktop";

export function detectPlatform(userAgent: string): Platform {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  return "desktop";
}

interface BuildUrlInput {
  platform: Platform;
  appId: string;
  backgroundImageUrl: string;
  stickerImageUrl: string;
  topBackgroundColor?: string;
  bottomBackgroundColor?: string;
}

export function buildInstagramStoryUrl(input: BuildUrlInput): string | null {
  const { platform, appId, backgroundImageUrl, stickerImageUrl } = input;
  if (platform === "desktop") return null;

  const params = new URLSearchParams({
    source_application: appId,
    backgroundImage: backgroundImageUrl,
    stickerImage: stickerImageUrl,
  });
  if (input.topBackgroundColor) params.set("topBackgroundColor", `#${input.topBackgroundColor}`);
  if (input.bottomBackgroundColor) params.set("bottomBackgroundColor", `#${input.bottomBackgroundColor}`);

  if (platform === "ios") {
    return `instagram-stories://share?${params.toString()}`;
  }
  return `intent://share?${params.toString()}#Intent;package=com.instagram.android;scheme=instagram-stories;end`;
}

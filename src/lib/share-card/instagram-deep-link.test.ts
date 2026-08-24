import { describe, it, expect } from "vitest";
import { buildInstagramStoryUrl, detectPlatform } from "./instagram-deep-link";

describe("detectPlatform", () => {
  it("detecta iOS", () => {
    expect(detectPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)")).toBe("ios");
    expect(detectPlatform("Mozilla/5.0 (iPad; CPU OS 16_0)")).toBe("ios");
  });

  it("detecta Android", () => {
    expect(detectPlatform("Mozilla/5.0 (Linux; Android 13; Pixel 7)")).toBe("android");
  });

  it("retorna desktop pra outros", () => {
    expect(detectPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X)")).toBe("desktop");
    expect(detectPlatform("")).toBe("desktop");
  });
});

describe("buildInstagramStoryUrl", () => {
  it("monta URL iOS com source_application + background + sticker", () => {
    const url = buildInstagramStoryUrl({
      platform: "ios",
      appId: "1234567890",
      backgroundImageUrl: "https://x/bg.png",
      stickerImageUrl: "https://x/sticker.png",
    });
    expect(url).toMatch(/^instagram-stories:\/\/share/);
    expect(url).toContain("source_application=1234567890");
    expect(url).toContain(encodeURIComponent("https://x/bg.png"));
  });

  it("monta intent Android", () => {
    const url = buildInstagramStoryUrl({
      platform: "android",
      appId: "1234567890",
      backgroundImageUrl: "https://x/bg.png",
      stickerImageUrl: "https://x/sticker.png",
    });
    expect(url).toMatch(/^intent:/);
    expect(url).toContain("package=com.instagram.android");
  });

  it("retorna null pra desktop (sem deep link, usa fallback navigator.share)", () => {
    const url = buildInstagramStoryUrl({
      platform: "desktop",
      appId: "1234567890",
      backgroundImageUrl: "https://x/bg.png",
      stickerImageUrl: "https://x/sticker.png",
    });
    expect(url).toBeNull();
  });
});

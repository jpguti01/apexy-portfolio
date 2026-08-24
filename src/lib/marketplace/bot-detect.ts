// src/lib/marketplace/bot-detect.ts
const BOT_PATTERN = /(googlebot|bingbot|yandex|ahrefsbot|semrushbot|baiduspider|duckduckbot|whatsapp|telegrambot|slackbot|facebookexternalhit|twitterbot|linkedinbot|discordbot|applebot|petalbot|mj12bot|dotbot|seznambot|naverbot|ia_archiver|googleother)/i;

export function isBot(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  return BOT_PATTERN.test(userAgent);
}

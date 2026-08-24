'use client';

import { useEffect } from 'react';

export const DEFAULT_BRAND_ACCENT = '#d4f56a';

export function isValidAccentHex(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

function hexToRgb(value: string): [number, number, number] {
  const normalized = value.slice(1);
  return [
    Number.parseInt(normalized.slice(0, 2), 16),
    Number.parseInt(normalized.slice(2, 4), 16),
    Number.parseInt(normalized.slice(4, 6), 16),
  ];
}

function toLinearChannel(channel: number) {
  const normalized = channel / 255;
  return normalized <= 0.03928
    ? normalized / 12.92
    : Math.pow((normalized + 0.055) / 1.055, 2.4);
}

function readableTextColor([r, g, b]: [number, number, number]) {
  const luminance =
    0.2126 * toLinearChannel(r) +
    0.7152 * toLinearChannel(g) +
    0.0722 * toLinearChannel(b);
  return luminance > 0.179 ? '#050507' : '#ffffff';
}

export function applyAccentColor(color: string | null | undefined) {
  if (typeof document === 'undefined') return;

  const accent = isValidAccentHex(color) ? color.toLowerCase() : DEFAULT_BRAND_ACCENT;
  const rgb = hexToRgb(accent);
  const rgbValue = rgb.join(' ');
  const onPrimary = readableTextColor(rgb);
  const root = document.documentElement;

  root.style.setProperty('--color-primary', accent);
  root.style.setProperty('--color-primary-rgb', rgbValue);
  root.style.setProperty('--color-accent', accent);
  root.style.setProperty('--color-on-primary', onPrimary);
  root.style.setProperty('--on-primary', onPrimary);
  root.style.setProperty('--gradient-primary', `linear-gradient(135deg, ${accent} 0%, rgb(${rgbValue} / 0.72) 100%)`);
  root.style.setProperty('--shadow-btn-primary', `0 4px 16px rgb(${rgbValue} / 0.30), 0 1px 0 rgba(255,255,255,0.08) inset`);
}

export function AccentColorBridge({ color }: { color: string | null | undefined }) {
  useEffect(() => {
    applyAccentColor(color);
  }, [color]);

  return null;
}

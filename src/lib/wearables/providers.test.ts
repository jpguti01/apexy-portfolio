import { describe, expect, it } from 'vitest'
import {
  formatProviderName,
  isKnownWearableSource,
  normalizeProviderSlug,
  providerToCheckinSource,
} from './providers'

describe('wearable provider registry', () => {
  it('formats major providers', () => {
    expect(formatProviderName('apple_health')).toBe('Apple Health / Apple Watch')
    expect(formatProviderName('health_connect')).toBe('Android Health Connect')
    expect(formatProviderName('samsung_health')).toBe('Samsung Health')
    expect(formatProviderName('google_fit')).toBe('Google Fit')
    expect(formatProviderName('garmin')).toBe('Garmin Connect')
    expect(formatProviderName('oura')).toBe('Oura Ring')
    expect(formatProviderName('whoop_v2')).toBe('WHOOP')
    expect(formatProviderName('withings')).toBe('Withings')
    expect(formatProviderName('fitbit')).toBe('Fitbit')
  })

  it('normalizes aliases from Junction payloads', () => {
    expect(normalizeProviderSlug('apple_health_kit')).toBe('apple_health')
    expect(normalizeProviderSlug('Health Connect')).toBe('health_connect')
    expect(normalizeProviderSlug('garmin_connect')).toBe('garmin')
    expect(normalizeProviderSlug('freestyle-libre')).toBe('freestyle_libre')
  })

  it('keeps daily_checkins.source compatible with the coarse DB check', () => {
    expect(providerToCheckinSource('apple_health_kit')).toBe('apple_health')
    expect(providerToCheckinSource('health_connect')).toBe('google_fit')
    expect(providerToCheckinSource('samsung_health')).toBe('google_fit')
    expect(providerToCheckinSource('garmin')).toBe('wearable')
    expect(providerToCheckinSource('oura')).toBe('wearable')
  })

  it('falls back safely for null or unknown providers', () => {
    expect(formatProviderName(null)).toBe('Outro dispositivo')
    expect(formatProviderName('xyz_unknown')).toBe('Outro dispositivo')
    expect(normalizeProviderSlug(undefined)).toBe('wearable')
    expect(providerToCheckinSource(undefined)).toBe('wearable')
  })

  it('accepts Apexy Connect API as a wearable ingestion source', () => {
    expect(isKnownWearableSource('api')).toBe(true)
    expect(isKnownWearableSource('app')).toBe(false)
  })
})

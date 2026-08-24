export interface WeightSeriesPoint {
  date: string
  weight: number
}

export interface PreparedWeightPoint extends WeightSeriesPoint {
  timestamp: number
}

export function prepareWeightSeries(data: WeightSeriesPoint[]): PreparedWeightPoint[] {
  const byDate = new Map<string, WeightSeriesPoint>()

  for (const point of data) {
    if (!Number.isFinite(point.weight) || !/^\d{4}-\d{2}-\d{2}/.test(point.date)) continue
    byDate.set(point.date.slice(0, 10), {
      date: point.date.slice(0, 10),
      weight: point.weight,
    })
  }

  return [...byDate.values()]
    .map((point) => ({
      ...point,
      timestamp: new Date(`${point.date}T12:00:00`).getTime(),
    }))
    .sort((a, b) => a.timestamp - b.timestamp)
}

export function getWeightDomain(
  data: PreparedWeightPoint[],
  targetWeightKg?: number | null,
): [number, number] {
  const values = data.map((point) => point.weight)
  if (targetWeightKg != null && Number.isFinite(targetWeightKg)) values.push(targetWeightKg)
  if (values.length === 0) return [0, 1]

  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min
  const padding = Math.max(0.6, range * 0.16)

  return [
    Math.floor((min - padding) * 2) / 2,
    Math.ceil((max + padding) * 2) / 2,
  ]
}

export function getTimeTicks(data: PreparedWeightPoint[]): number[] {
  if (data.length === 0) return []
  if (data.length === 1) return [data[0].timestamp]

  return [
    ...new Set(
      [0, Math.round((data.length - 1) / 2), data.length - 1].map(
        (index) => data[index].timestamp,
      ),
    ),
  ]
}

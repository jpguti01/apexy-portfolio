import { ProfessionalWeightChart } from '@/components/patient/professional-weight-chart'

interface DataPoint {
  date: string
  weight: number
}

interface Props {
  data: DataPoint[]
}

export function WeightChart({ data }: Props) {
  if (data.length < 2) return null
  return <ProfessionalWeightChart data={data} />
}

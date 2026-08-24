import { PageTransition } from '@/components/motion/PageTransition'

export default function DoctorTemplate({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>
}

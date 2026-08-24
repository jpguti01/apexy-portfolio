import Link from 'next/link'
import { FileText } from 'lucide-react'

interface Exam {
  id: string
  lab_name: string | null
  exam_date: string
}

interface Props {
  exams: Exam[]
}

export function RecentExamsCard({ exams }: Props) {
  if (exams.length === 0) {
    return (
      <div className="apex-card p-4">
        <h3 className="font-syne text-sm font-bold mb-2">Exames recentes</h3>
        <p className="text-xs text-text-muted">Nenhum exame registrado ainda.</p>
      </div>
    )
  }

  const sevenDaysAgo = Date.now() - 7 * 86400000

  return (
    <div className="apex-card p-4">
      <h3 className="font-syne text-sm font-bold mb-3">Exames recentes</h3>
      <ul className="space-y-2">
        {exams.slice(0, 3).map((e) => {
          const isNew = new Date(e.exam_date + 'T12:00:00').getTime() > sevenDaysAgo
          return (
            <li key={e.id}>
              <Link
                href={`/progresso?exam=${e.id}`}
                className="flex items-center gap-2 text-xs text-text-primary hover:text-brand-primary transition"
              >
                <FileText size={12} className="text-text-muted flex-shrink-0" />
                <span className="truncate flex-1">{e.lab_name ?? 'Exame'}</span>
                {isNew && (
                  <span className="text-[9px] uppercase font-bold bg-brand-primary/15 text-brand-primary px-1.5 py-0.5 rounded">
                    novo
                  </span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

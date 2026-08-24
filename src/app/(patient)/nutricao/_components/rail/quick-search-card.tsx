'use client'

import { useState, useEffect } from 'react'
import { Search } from 'lucide-react'

interface Result {
  id: string
  name: string
  category: string | null
  brand: string | null
  calories: number
}

export function QuickSearchCard() {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Result[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (q.length < 2) {
      setResults([])
      return
    }
    setLoading(true)
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/food-library/search?q=${encodeURIComponent(q)}&limit=5`,
        )
        if (res.ok) {
          const data = await res.json()
          setResults(data.results ?? [])
        }
      } finally {
        setLoading(false)
      }
    }, 250)
    return () => clearTimeout(t)
  }, [q])

  return (
    <div className="apex-card p-4">
      <h3 className="font-syne text-sm font-bold mb-2">Busca rápida</h3>
      <div className="relative mb-2">
        <Search
          size={12}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-faint"
        />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Alimento..."
          className="w-full bg-app-bg3 border border-border-strong rounded-input pl-7 pr-2 py-1.5 text-xs text-text-primary outline-none focus:border-brand-primary"
        />
      </div>
      {loading && <p className="text-[10px] text-text-faint">Buscando...</p>}
      {!loading && results.length > 0 && (
        <ul className="space-y-1.5">
          {results.map((r) => (
            <li key={r.id} className="text-xs flex items-center justify-between gap-2">
              <span className="text-text-primary truncate flex-1">{r.name}</span>
              <span className="text-[10px] font-mono text-text-faint flex-shrink-0">
                {Math.round(r.calories)}kcal
              </span>
            </li>
          ))}
        </ul>
      )}
      {!loading && q.length >= 2 && results.length === 0 && (
        <p className="text-[10px] text-text-faint">Nenhum resultado.</p>
      )}
    </div>
  )
}

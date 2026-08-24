import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PlanGoalsRail } from './plan-goals-rail'

describe('PlanGoalsRail', () => {
  it('reports coherent targets and plan totals', () => {
    render(
      <PlanGoalsRail
        current={{ calories: 2000, protein: 150, carbs: 250, fat: 44 }}
        targets={{ kcal: '2000', protein: '150', carbs: '250', fat: '44' }}
        onChange={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Revisar metas' }))

    expect(screen.getByText(/coerentes dentro da margem de 10%/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ocultar revisão' })).toHaveAttribute('aria-expanded', 'true')
  })

  it('identifies macro calories and totals outside the target', () => {
    render(
      <PlanGoalsRail
        current={{ calories: 2500, protein: 100, carbs: 350, fat: 80 }}
        targets={{ kcal: '2200', protein: '150', carbs: '180', fat: '50' }}
        onChange={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Revisar metas' }))

    expect(screen.getByText(/metas de macros somam/i)).toBeInTheDocument()
    expect(screen.getByText(/acima da meta de calorias/i)).toBeInTheDocument()
    expect(screen.getByText(/abaixo da meta de proteína/i)).toBeInTheDocument()
  })

  it('asks for all targets before reviewing', () => {
    render(
      <PlanGoalsRail
        current={{ calories: 0, protein: 0, carbs: 0, fat: 0 }}
        targets={{ kcal: '', protein: '', carbs: '', fat: '' }}
        onChange={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Revisar metas' }))
    expect(screen.getByText(/preencha as quatro metas/i)).toBeInTheDocument()
  })
})

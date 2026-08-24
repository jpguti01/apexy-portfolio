import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import {
  Card2, Btn2, Pill2, Avatar2, Stat2, SectionTitle2, Segmented2,
  Sparkline, WaveChart, Bar, MultiRing, DotGrid,
} from '@/components/ui-2.0'

describe('ui-2.0 primitives smoke', () => {
  it('Card2 renders children with data-design flag', () => {
    const { container } = render(<Card2>hello</Card2>)
    expect(container.querySelector('[data-design="2.0"]')).toBeTruthy()
    expect(screen.getByText('hello')).toBeTruthy()
  })

  it('Btn2 renders text and is enabled by default', () => {
    render(<Btn2>click</Btn2>)
    const btn = screen.getByRole('button', { name: 'click' })
    expect(btn).toBeTruthy()
    expect(btn).not.toBeDisabled()
  })

  it('Btn2 disabled when loading', () => {
    render(<Btn2 loading>submit</Btn2>)
    expect(screen.getByText('submit').closest('button')).toBeDisabled()
  })

  it('Pill2 supports soft variant', () => {
    const { container } = render(<Pill2 tone="success" soft>OK</Pill2>)
    expect(container.querySelector('[data-design="2.0"]')).toBeTruthy()
  })

  it('Avatar2 renders initials when no src', () => {
    render(<Avatar2 initials="JG" />)
    expect(screen.getByText('JG')).toBeTruthy()
  })

  it('Stat2 renders label and value', () => {
    render(<Stat2 label="Pacientes" value={47} />)
    expect(screen.getByText('Pacientes')).toBeTruthy()
    expect(screen.getByText('47')).toBeTruthy()
  })

  it('SectionTitle2 renders accessory', () => {
    render(<SectionTitle2 accessory={<span>x</span>}>Title</SectionTitle2>)
    expect(screen.getByText('Title')).toBeTruthy()
    expect(screen.getByText('x')).toBeTruthy()
  })

  it('Segmented2 calls onChange with new value', () => {
    const handle = vi.fn()
    render(<Segmented2 options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} value="a" onChange={handle} />)
    fireEvent.click(screen.getByText('B'))
    expect(handle).toHaveBeenCalledWith('b')
  })

  it('Sparkline renders an SVG path for any non-empty values', () => {
    const { container } = render(<Sparkline values={[1, 2, 3, 4]} />)
    expect(container.querySelector('path')).toBeTruthy()
  })

  it('Sparkline returns null on empty values', () => {
    const { container } = render(<Sparkline values={[]} />)
    expect(container.querySelector('svg')).toBeNull()
  })

  it('WaveChart renders a path', () => {
    const { container } = render(<WaveChart values={[1, 5, 2, 8, 3]} />)
    expect(container.querySelector('path')).toBeTruthy()
  })

  it('Bar clamps value to [0,1]', () => {
    const { container } = render(<Bar value={1.5} />)
    const inner = container.firstElementChild?.firstElementChild as HTMLElement | null
    expect(inner?.getAttribute('style')).toContain('width: 100%')
  })

  it('MultiRing renders one circle pair per ring', () => {
    const { container } = render(<MultiRing rings={[{ value: 0.5 }, { value: 0.3 }]} />)
    expect(container.querySelectorAll('circle').length).toBe(4) // track + progress per ring
  })

  it('DotGrid renders absolutely positioned div', () => {
    const { container } = render(<DotGrid />)
    expect(container.querySelector('[data-design="2.0"]')).toBeTruthy()
  })
})

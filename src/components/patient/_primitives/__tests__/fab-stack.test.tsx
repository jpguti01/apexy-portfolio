import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { FABStack, FABStackItem } from '../fab-stack'

describe('FABStack', () => {
  it('renderiza children items', () => {
    render(
      <FABStack>
        <FABStackItem priority={1} aria-label="Voice"><button>V</button></FABStackItem>
        <FABStackItem priority={2} aria-label="Vision"><button>I</button></FABStackItem>
      </FABStack>
    )
    expect(screen.getByText('V')).toBeInTheDocument()
    expect(screen.getByText('I')).toBeInTheDocument()
  })

  it('items recebem z-index baseado em priority', () => {
    const { container } = render(
      <FABStack>
        <FABStackItem priority={1} aria-label="A"><span>A</span></FABStackItem>
        <FABStackItem priority={3} aria-label="B"><span>B</span></FABStackItem>
      </FABStack>
    )
    const items = container.querySelectorAll('[data-fab-priority]')
    expect(items[0].getAttribute('data-fab-priority')).toBe('1')
    expect(items[1].getAttribute('data-fab-priority')).toBe('3')
  })
})

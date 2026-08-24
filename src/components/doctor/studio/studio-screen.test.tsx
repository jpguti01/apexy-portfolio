import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { StudioScreen } from './studio-screen'

const push = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}))

describe('StudioScreen', () => {
  it('lets the specialist choose a template and open the prepared posting flow', () => {
    render(<StudioScreen />)

    fireEvent.click(screen.getByRole('button', { name: /receita rapida com macros/i }))
    fireEvent.click(screen.getByRole('button', { name: /abrir area de postagem/i }))

    expect(push).toHaveBeenCalledWith(
      expect.stringContaining('/marketplace/conteudo/videos/novo?'),
    )
    expect(push).toHaveBeenCalledWith(expect.stringContaining('source=apex-studio'))
    expect(push).toHaveBeenCalledWith(expect.stringContaining('template=quick-recipe'))
    expect(push).toHaveBeenCalledWith(expect.stringContaining('platforms=instagram%2Ctiktok%2Cyoutube'))
  })

  it('shows a clear fallback when direct recording is unavailable', async () => {
    render(<StudioScreen />)

    fireEvent.click(screen.getByRole('button', { name: /gravar com ia/i }))

    await waitFor(() => {
      expect(screen.getByText(/navegador nao liberou camera\/microfone/i)).toBeInTheDocument()
    })
  })
})

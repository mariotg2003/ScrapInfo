import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ContentCard from '../src/components/ContentCard'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('ContentCard', () => {
  it('shows loading cards until products arrive', async () => {
    let resolveFetch!: (response: Partial<Response>) => void
    vi.stubGlobal('fetch', vi.fn(() => new Promise(resolve => { resolveFetch = resolve })))

    const { container } = render(<ContentCard type="ram" name="Memorias RAM" />)

    expect(screen.getByRole('status')).toHaveTextContent('Cargando Memorias RAM')
    expect(container.querySelectorAll('.card-skeleton')).toHaveLength(4)
    expect(container.querySelector('.content-card-container')).toHaveAttribute('aria-busy', 'true')

    await act(async () => {
      resolveFetch({ json: async () => [{
        id: '1',
        product_name: 'Memoria RAM',
        product_price: '50 €',
        product_img: '/ram.jpg',
        product_link: 'memoria-ram',
      }] })
    })

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(container.querySelectorAll('.card-skeleton')).toHaveLength(0)
    expect(screen.getByText('Memoria RAM')).toBeInTheDocument()
    expect(container.querySelector('.content-card-container')).toHaveAttribute('aria-busy', 'false')
  })

  it('stops loading when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('API unavailable')))
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { container } = render(<ContentCard type="ram" name="Memorias RAM" />)

    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument())
    expect(container.querySelectorAll('.card-skeleton')).toHaveLength(0)
    expect(logError).toHaveBeenCalled()
  })

  it('shows loading cards for a new type and ignores the previous response', async () => {
    const requests: Array<(response: Partial<Response>) => void> = []
    vi.stubGlobal('fetch', vi.fn(() => new Promise(resolve => { requests.push(resolve) })))

    const { rerender } = render(<ContentCard type="ram" name="Memorias RAM" />)
    rerender(<ContentCard type="ratones" name="Ratones" />)

    await act(async () => {
      requests[0]({ json: async () => [{
        id: '1',
        product_name: 'Memoria anterior',
        product_price: '50 €',
        product_img: '/ram.jpg',
        product_link: 'memoria',
      }] })
    })

    expect(screen.getByRole('status')).toHaveTextContent('Cargando Ratones')
    expect(screen.queryByText('Memoria anterior')).not.toBeInTheDocument()

    await act(async () => {
      requests[1]({ json: async () => [] })
    })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})

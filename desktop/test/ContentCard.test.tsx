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

  it('sorts numeric and formatted prices without refetching, keeping missing prices last', async () => {
    const products = [
      { id: '1', product_name: 'Caro', product_price: '1.234,56 €' },
      { id: '2', product_name: 'Sin precio', product_price: '' },
      { id: '3', product_name: 'Barato', product_price: 9.5 },
      { id: '4', product_name: 'Intermedio', product_price: '99.99' },
      { id: '5', product_name: 'Mismo precio', product_price: '9,50 €' },
    ].map(product => ({ ...product, product_img: '/img.jpg', product_link: product.id }))
    const fetchMock = vi.fn().mockResolvedValue({ json: async () => products })
    vi.stubGlobal('fetch', fetchMock)

    const { container, rerender } = render(<ContentCard type="ram" name="RAM" order="price-asc" />)
    await screen.findByText('Caro')
    const names = () => Array.from(container.querySelectorAll('.card_name'), element => element.textContent)

    expect(names()).toEqual(['Barato', 'Mismo precio', 'Intermedio', 'Caro', 'Sin precio'])
    rerender(<ContentCard type="ram" name="RAM" order="price-desc" />)
    expect(names()).toEqual(['Caro', 'Intermedio', 'Barato', 'Mismo precio', 'Sin precio'])
    rerender(<ContentCard type="ram" name="RAM" order="original" />)
    expect(names()).toEqual(['Caro', 'Sin precio', 'Barato', 'Intermedio', 'Mismo precio'])
    expect(fetchMock).toHaveBeenCalledOnce()
  })
})

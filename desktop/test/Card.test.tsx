import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isTauri } from '@tauri-apps/api/core'
import { openUrl } from '@tauri-apps/plugin-opener'
import Card from '../src/components/Card'

vi.mock('@tauri-apps/api/core', () => ({ isTauri: vi.fn() }))
vi.mock('@tauri-apps/plugin-opener', () => ({ openUrl: vi.fn() }))

const product = {
  id: '1',
  product_name: 'Procesador IntelÂ® Core',
  product_price: '199,99 €',
  product_img: '/processor.jpg',
  product_link: 'procesador-intel-core',
  product_old_price: '229,99 €',
}

beforeEach(() => {
  vi.mocked(isTauri).mockReturnValue(false)
  vi.mocked(openUrl).mockResolvedValue(undefined)
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

describe('Card', () => {
  it('renders normalized product information', () => {
    render(<Card data={product} />)

    expect(screen.getByRole('img', { name: 'Procesador Intel® Core' })).toBeInTheDocument()
    expect(screen.getByText('199,99 €')).toBeInTheDocument()
    expect(screen.getByText('229,99 €')).toBeInTheDocument()
  })

  it.each(['procesador-intel-core', '/procesador-intel-core'])('opens a product with path %s', (productLink) => {
    const openWindow = vi.spyOn(window, 'open').mockImplementation(() => null)
    render(<Card data={{ ...product, product_link: productLink }} />)

    fireEvent.click(screen.getByRole('img', { name: 'Procesador Intel® Core' }))

    expect(openWindow).toHaveBeenCalledWith(
      'https://www.pccomponentes.com/procesador-intel-core',
      '_blank',
    )
  })

  it('opens the normalized URL in the default browser on desktop', () => {
    vi.mocked(isTauri).mockReturnValue(true)
    render(<Card data={{ ...product, product_link: '/procesador-intel-core' }} />)

    fireEvent.click(screen.getByRole('img', { name: 'Procesador Intel® Core' }))

    expect(openUrl).toHaveBeenCalledWith('https://www.pccomponentes.com/procesador-intel-core')
  })
})
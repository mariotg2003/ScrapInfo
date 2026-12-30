import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'

const tauri = vi.hoisted(() => ({ invoke: vi.fn(), isTauri: vi.fn(() => true) }))
vi.mock('@tauri-apps/api/core', () => tauri)
vi.mock('../src/components/ContentCard', () => ({ default: ({ name, order }: { name: string, order: string }) => <p data-order={order}>{name}</p> }))

beforeEach(() => {
  localStorage.clear()
  tauri.isTauri.mockReturnValue(true)
  tauri.invoke.mockReset()
  tauri.invoke.mockImplementation((command: string) => command === 'project_path' ? Promise.resolve('C:\\ScrapInfo') : Promise.resolve())
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('desktop execution', () => {
  it('asks for confirmation and displays progress until execution finishes', async () => {
    let finish!: () => void
    tauri.invoke.mockImplementation((command: string) => command === 'project_path'
      ? Promise.resolve('C:\\ScrapInfo')
      : new Promise<void>(resolve => { finish = resolve }))
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<App />)

    await waitFor(() => expect(screen.getByLabelText('Carpeta de ScrapInfo')).toHaveValue('C:\\ScrapInfo'))
    fireEvent.click(screen.getByRole('button', { name: 'Ejecutar extracción' }))
    expect(confirm).toHaveBeenCalledOnce()
    expect(tauri.invoke).toHaveBeenCalledWith('run_scrapinfo', { path: 'C:\\ScrapInfo' })
    expect(screen.getByRole('button', { name: 'Ejecutando...' })).toBeDisabled()

    await act(async () => finish())
    expect(screen.getByRole('status')).toHaveTextContent('Extracción finalizada')
    expect(screen.getByRole('button', { name: 'Ejecutar extracción' })).toBeEnabled()
  })

  it('does not execute when confirmation is cancelled', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<App />)
    await waitFor(() => expect(screen.getByLabelText('Carpeta de ScrapInfo')).toHaveValue('C:\\ScrapInfo'))
    fireEvent.click(screen.getByRole('button', { name: 'Ejecutar extracción' }))
    expect(tauri.invoke).not.toHaveBeenCalledWith('run_scrapinfo', expect.anything())
  })

  it('reports execution errors and allows retrying', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    tauri.invoke.mockImplementation((command: string) => command === 'project_path'
      ? Promise.resolve('C:\\ScrapInfo')
      : Promise.reject('No se encontró el notebook'))
    render(<App />)
    await waitFor(() => expect(screen.getByLabelText('Carpeta de ScrapInfo')).toHaveValue('C:\\ScrapInfo'))
    fireEvent.click(screen.getByRole('button', { name: 'Ejecutar extracción' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No se encontró el notebook')
    expect(screen.getByRole('button', { name: 'Ejecutar extracción' })).toBeEnabled()
  })

  it('disables execution in a browser', () => {
    tauri.isTauri.mockReturnValue(false)
    render(<App />)
    expect(screen.getByRole('button', { name: 'Ejecutar extracción' })).toBeDisabled()
  })

  it('applies the selected order to every category', () => {
    tauri.isTauri.mockReturnValue(false)
    const { container } = render(<App />)
    fireEvent.change(screen.getByLabelText('Ordenar productos'), { target: { value: 'price-asc' } })
    const categories = container.querySelectorAll('.product-section p')
    expect(categories.length).toBeGreaterThan(0)
    categories.forEach(category => expect(category).toHaveAttribute('data-order', 'price-asc'))
  })
})

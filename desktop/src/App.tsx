import { useEffect, useState } from 'react'
import { invoke, isTauri } from '@tauri-apps/api/core'
import './App.css'
import ContentCard from './components/ContentCard'
import type { ProductOrder } from './components/ContentCard'
import PcData from './data/PcComponentes.json'

type RunStatus = { kind: 'running' | 'success' | 'error'; text: string }

function App() {
  const sections = PcData.sections
  const sectionKeys = Object.keys(sections) as Array<keyof typeof sections>
  const desktop = isTauri()
  const [path, setPath] = useState(() => localStorage.getItem('scrapinfo-path') ?? '')
  const [status, setStatus] = useState<RunStatus | null>(null)
  const [revision, setRevision] = useState(0)
  const [order, setOrder] = useState<ProductOrder>('original')

  useEffect(() => {
    if (!desktop) return
    let active = true
    void invoke<string | null>('project_path').then(root => {
      if (active && root) setPath(current => current || root)
    }).catch(error => {
      if (active) setStatus({ kind: 'error', text: `No se pudo localizar ScrapInfo: ${String(error)}` })
    })
    return () => { active = false }
  }, [desktop])

  async function runScraping() {
    const root = path.trim()
    if (!root) {
      setStatus({ kind: 'error', text: 'Indica la ruta de la carpeta de ScrapInfo.' })
      return
    }
    if (!window.confirm('La extracción actualizará la base de datos configurada en ScrapInfo. ¿Quieres continuar?')) return

    localStorage.setItem('scrapinfo-path', root)
    setStatus({ kind: 'running', text: 'Ejecutando la extracción. Esto puede tardar unos minutos...' })
    try {
      await invoke('run_scrapinfo', { path: root })
      setStatus({ kind: 'success', text: 'Extracción finalizada. Actualizando los productos...' })
      setRevision(current => current + 1)
    } catch (error) {
      setStatus({ kind: 'error', text: `No se pudo completar la extracción: ${String(error)}` })
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <a className="brand" href="#inicio" aria-label="ScrapInfo, inicio">
          <img src="/ScrapLogo.png" alt="" />
          <span><strong>ScrapInfo</strong><small>PRODUCT DISCOVERY</small></span>
        </a>
        <span className="header-label">Tu escaparate tecnológico</span>
      </header>
      <main id="inicio">
        <section className="hero-panel">
          <div className="hero-copy">
            <span className="eyebrow"><span className="live-dot" /> TU PANEL DE PRODUCTOS</span>
            <h1>Encuentra lo mejor<br /><span>de tecnología.</span></h1>
            <p>Explora los productos de PcComponentes por categoría y mantén tu escaparate actualizado.</p>
            <a className="hero-link" href="#productos">Explorar productos <span aria-hidden="true">→</span></a>
          </div>
          <div className="run-panel">
            <div className="run-panel-heading">
              <span className="run-icon" aria-hidden="true">↻</span>
              <div><h2>Actualizar productos</h2><p>Ejecuta ScrapInfo desde aquí</p></div>
            </div>
            <label htmlFor="scrap-path">Carpeta de ScrapInfo</label>
            <input id="scrap-path" type="text" placeholder="C:\...\ScrapInfo" value={path}
              disabled={!desktop || status?.kind === 'running'} onChange={event => setPath(event.target.value)} />
            <button type="button" className="run-button" disabled={!desktop || status?.kind === 'running'} onClick={() => void runScraping()}>
              <span aria-hidden="true">{status?.kind === 'running' ? '◌' : '▶'}</span>
              {status?.kind === 'running' ? 'Ejecutando...' : 'Ejecutar extracción'}
            </button>
            {status ? (
              <p className={`run-status ${status.kind}`} role={status.kind === 'error' ? 'alert' : 'status'}>{status.text}</p>
            ) : (
              <p className="run-hint">{desktop ? 'Necesitas el proyecto y su entorno Python configurado.' : 'La ejecución está disponible en la aplicación de escritorio.'}</p>
            )}
          </div>
        </section>
        <section className="catalog" id="productos">
          <div className="catalog-heading">
            <div><span className="eyebrow">DESCUBRE TU PRÓXIMA COMPRA</span><h2>Explora por categoría</h2></div>
            <span className="catalog-count">{sectionKeys.length} categorías</span>
          </div>
          <nav className="category-nav" aria-label="Categorías de productos">
            {sectionKeys.map(key => <a key={key} href={`#${key}`}>{sections[key]}</a>)}
          </nav>
          <div className="catalog-order">
            <label htmlFor="product-order">Ordenar productos</label>
            <select id="product-order" value={order} onChange={event => {
              const value = event.target.value
              if (value === 'original' || value === 'price-asc' || value === 'price-desc') setOrder(value)
            }}>
              <option value="original">Orden original</option>
              <option value="price-asc">Precio: de menor a mayor</option>
              <option value="price-desc">Precio: de mayor a menor</option>
            </select>
          </div>
          {sectionKeys.map(key => (
            <section id={key} className="product-section" key={`${key}-${revision}`} aria-label={sections[key]}>
              <ContentCard type={key} name={sections[key]} order={order} />
            </section>
          ))}
        </section>
      </main>
      <footer>ScrapInfo <span>·</span> Tu tecnología, en un solo lugar.</footer>
    </div>
  )
}

export default App

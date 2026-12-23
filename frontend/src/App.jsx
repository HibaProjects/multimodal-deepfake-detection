import { useEffect, useState } from 'react'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import Dashboard from './pages/Dashboard.jsx'
import About from './pages/About.jsx'
import { useApiStatus } from './hooks/useAnalysis.js'

const PAGES = ['home', 'dashboard', 'about']
const pageFromHash = () => {
  const p = window.location.hash.replace('#/', '')
  return PAGES.includes(p) ? p : 'home'
}

const savedTheme = () => {
  try {
    return localStorage.getItem('theme') || (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  } catch {
    return 'light'
  }
}

export default function App() {
  const [page, setPage] = useState(pageFromHash)
  const [theme, setTheme] = useState(savedTheme)
  const online = useApiStatus()

  // keeps the page in the address (#/dashboard) so the browser Back button works
  useEffect(() => {
    const onHash = () => setPage(pageFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('theme', theme)
    } catch {
      /* ignore */
    }
  }, [theme])

  const navigate = (p) => {
    window.location.hash = `/${p}`
    window.scrollTo(0, 0)
  }

  return (
    <div className="app">
      <Navbar page={page} onNavigate={navigate} online={online} theme={theme} onTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))} />
      <main key={page} className="page-enter">
        {page === 'home' && <Home onNavigate={navigate} />}
        {page === 'dashboard' && <Dashboard online={online} />}
        {page === 'about' && <About />}
      </main>
      <Footer />
    </div>
  )
}

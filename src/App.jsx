import { useEffect, useState } from 'react'
import { API_BASE } from './api/base.js'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import Services from './pages/Services.jsx'
import About from './pages/About.jsx'
import Contact from './pages/Contact.jsx'
import Privacy from './pages/Privacy.jsx'
import Terms from './pages/Terms.jsx'
import Careers from './pages/Careers.jsx'
import Admin from './pages/Admin.jsx'
import AdminReset from './pages/AdminReset.jsx'
import NotFound from './pages/NotFound.jsx'
import Connect from './pages/Connect.jsx'
import { cards } from './data/content.js'

const pages = {
  '/': [Home, ''],
  '/services': [Services, 'Services'],
  '/about': [About, 'About'],
  '/careers': [Careers, 'Careers'],
  '/contact': [Contact, 'Contact us'],
  '/admin': [Admin, 'Admin'],
  '/admin/reset': [AdminReset, 'Reset password'],
  '/privacy': [Privacy, 'Privacy Policy'],
  '/terms': [Terms, 'Terms & Conditions'],
}

const here = () => location.pathname.replace(/\/+$/, '') || '/'

export default function App() {
  const [path, setPath] = useState(here)
  // /connect/<id> is a business card page; it has no menu bar or footer, like the admin screens.
  const cardId = path.match(/^\/connect\/([^/]+)$/)?.[1]
  const card = cardId && cards[cardId]
  const [Page, title] = card
    ? [Connect, card.name]
    : pages[path] || [NotFound, 'Page not found']
  const admin = path.startsWith('/admin') || Boolean(card)

  useEffect(() => {
    const sync = () => setPath(here())
    const onClick = (e) => {
      const a = e.target.closest?.('a[href]')
      if (!a || a.origin !== location.origin || a.target || a.hash) return
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      if (a.pathname !== location.pathname) history.pushState(null, '', a.pathname)
      sync()
      window.scrollTo({ top: 0, behavior: 'instant' }) 
      document.querySelector('main')?.focus({ preventScroll: true }) 
    }
    window.addEventListener('popstate', sync)
    document.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('popstate', sync)
      document.removeEventListener('click', onClick)
    }
  }, [])

  useEffect(() => {
    document.title = title ? `${title} | FORTHZEN` : 'FORTHZEN'
  }, [title])

  // Render's free tier spins the backend down after ~15 min idle, so the next request pays a slow
  // cold start. Pinging it every 2 minutes while the site is open keeps it awake.
  useEffect(() => {
    const ping = () => fetch(API_BASE + '/api/health').catch(() => {})
    const id = setInterval(ping, 2 * 60 * 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <>
      {!admin && <Header path={path} />}
      <main tabIndex={-1}>
        <Page id={cardId} />
      </main>
      {!admin && <Footer />}
    </>
  )
}

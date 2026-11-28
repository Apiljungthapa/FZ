import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { clients, clientsIntro } from '../data/content.js'

// One client: its logo only. If the logo file is missing, the name is shown so the row is never empty.
function ClientLogo({ name, src }) {
  const [ok, setOk] = useState(true)
  return ok ? <img src={src} alt={name} loading="lazy" decoding="async" onError={() => setOk(false)} /> : name
}

// "Trusted by leading organizations": a dark panel with a heading, three assurances, and a row of
// client logos. Four or fewer logos sit centred and still; more than that scroll continuously on
// every screen size, as a CSS marquee over the list repeated an even number of times. Each half of
// the track has to be at least as wide as the panel or a gap opens up mid-loop, so the repeat count
// is measured from the rendered logo width (which changes with the breakpoints in index.css).
export default function Clients() {
  const { title, text, badges } = clientsIntro
  const moving = clients.length > 4
  const box = useRef(null)
  const [copies, setCopies] = useState(2)

  useEffect(() => {
    if (!moving) return
    const el = box.current
    const fit = () => {
      const item = el.querySelector('.logo-item')
      const setWidth = item ? item.getBoundingClientRect().width * clients.length : 0
      if (setWidth) setCopies(2 * Math.max(1, Math.ceil(el.clientWidth / setWidth)))
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    return () => observer.disconnect()
  }, [moving])

  // One logo every 2.5s, whatever the repeat count, so the speed stays the same on every screen.
  const duration = (copies / 2) * clients.length * 2.5

  return (
    <div className="clients dark">
      <h3>{title}</h3>
      <p>{text}</p>
      <ul className="assurances">
        {badges.map(([icon, label]) => (
          <li key={label}><Icon name={icon} />{label}</li>
        ))}
      </ul>
      <div ref={box} className={moving ? 'logo-slider moving' : 'logo-slider'}>
        <ul className="logo-track" style={moving ? { animationDuration: `${duration}s` } : undefined}>
          {Array.from({ length: moving ? copies : 1 }, (_, copy) => (
            clients.map(([name, logo]) => (
              // Only the first pass is read out; the repeats are decoration.
              <li className="logo-item" key={`${copy}-${name}`} aria-hidden={copy > 0 || undefined}>
                <ClientLogo name={name} src={logo} />
              </li>
            ))
          ))}
        </ul>
      </div>
    </div>
  )
}

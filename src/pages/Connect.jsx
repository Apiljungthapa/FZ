import Icon from '../components/Icon.jsx'
import ChannelLink from '../components/ChannelLink.jsx'
import NotFound from './NotFound.jsx'
import { cards, contact, logo, logoMark } from '../data/content.js'

const site = 'https://forthzen.com'
const company = 'FORTHZEN Technology'

// The company's own social profiles, taken from the shared contact list.
const social = (icon) => contact.channels.find(([i]) => i === icon)

// Text inside a contact file has to escape these characters.
const esc = (s) => String(s).replace(/([\\,;])/g, '\\$1').replace(/\n/g, '\\n')

// Builds the contact file (vCard 3.0, which iPhone and Android both read).
function vcard(card) {
  // The last word is the surname; everything before it is the first name (e.g. "Miraj Deep" + "Bhandari").
  const words = card.name.trim().split(/\s+/)
  const last = words.length > 1 ? words.pop() : ''
  const first = words.join(' ')
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${esc(last)};${esc(first)};;;`,
    `FN:${esc(card.name)}`,
    `ORG:${esc(company)}`,
    card.role && `TITLE:${esc(card.role)}`,
    `TEL;TYPE=CELL,VOICE:${card.phone.replace(/[^\d+]/g, '')}`,
    card.email && `EMAIL;TYPE=WORK,INTERNET:${card.email}`,
    `URL:${site}`,
    card.linkedin && `X-SOCIALPROFILE;TYPE=linkedin:${card.linkedin}`,
    card.linkedin && `NOTE:LinkedIn: ${esc(card.linkedin)}`,
    'END:VCARD',
  ]
  return lines.filter(Boolean).join('\r\n') + '\r\n'
}

function saveContact(card) {
  const file = new Blob([vcard(card)], { type: 'text/vcard;charset=utf-8' })
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = `${card.name.replace(/\s+/g, '-')}.vcf`
  a.target = '_blank' // keeps the site's own link handler (App.jsx) from treating it as a page change
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

// Digital business card at /connect/<id>: who the person is, ways to reach them and the company,
// a button that saves them to the phone's contacts, and one to book a consultation.
export default function Connect({ id }) {
  const card = cards[id]
  if (!card) return <NotFound />

  const initials = card.name.split(' ').map((w) => w[0]).join('').slice(0, 2)
  const personal = [
    ['phone', 'Call', card.phone, `tel:${card.phone.replace(/[^\d+]/g, '')}`],
    card.linkedin && ['linkedin', 'LinkedIn', 'in/' + card.linkedin.split('/in/')[1].replace(/\/$/, ''), card.linkedin],
    card.email && ['mail', 'Email', card.email, `mailto:${card.email}`],
  ].filter(Boolean)
  const companyLinks = [
    social('instagram'),
    social('facebook'),
    social('linkedin'),
    ['globe', 'Website', 'forthzen.com', site],
  ].filter(Boolean)

  const row = ([icon, label, text, href]) => (
    <li key={label + href}>
      <ChannelLink href={href}>
        <span className="icon-box"><Icon name={icon} /></span>
        <span><small>{label}</small>{text}</span>
        <Icon name="arrow" />
      </ChannelLink>
    </li>
  )

  return (
    <section className="connect dark">
      <article className="connect-card">
        <header className="connect-head">
          <a href="/" className="connect-logo"><img src={logo} alt="FORTHZEN Technology" width="879" height="193" /></a>
          <div className="connect-avatar" aria-hidden="true">{initials}</div>
          <h1>{card.name}</h1>
          {card.role && <p className="connect-role">{card.role}</p>}
          <p className="connect-org">{company}</p>
        </header>

        <ul className="connect-list">{personal.map(row)}</ul>

        <h2 className="connect-sub">
          <img src={logoMark} alt="" width="20" height="20" />
          {company}
        </h2>
        <ul className="connect-list">{companyLinks.map(row)}</ul>

        <div className="connect-actions">
          <button className="btn btn-primary btn-lg" type="button" onClick={() => saveContact(card)}>
            <Icon name="plus" />Save contact
          </button>
          <a className="btn btn-outline btn-lg" href="/contact">Book a free consultation</a>
        </div>

        <p className="connect-foot">© {new Date().getFullYear()} {company}</p>
      </article>
    </section>
  )
}

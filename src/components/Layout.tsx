import { NavLink, Outlet, useLocation } from 'react-router'
import { useSiteMode } from '../lib/mode'

const REGULAR_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/countdown', label: 'Countdown' },
  { to: '/bucket-list', label: 'List' },
  { to: '/map', label: 'Map' },
]

/**
 * Logged-in shell. The nav is a floating text pill: bottom center on iPhone, top center on
 * laptop (see .nav in global.css). During the anniversary week there is no nav at all.
 * Log out lives at the bottom of the home page.
 */
export default function Layout() {
  const mode = useSiteMode()
  const { pathname } = useLocation()
  // The anniversary chapters have their own bottom controls, so no main nav there.
  const showNav = mode === 'regular' && pathname !== '/anniversary'

  return (
    <div className="app">
      <main className="app-main">
        <Outlet />
      </main>
      {showNav && (
        <nav className="nav" aria-label="Main">
          {REGULAR_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === '/'} className="nav-link">
              {link.label}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}

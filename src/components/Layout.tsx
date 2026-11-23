import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../lib/auth'
import { useSiteMode } from '../lib/mode'

const REGULAR_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/countdown', label: 'Countdown' },
  { to: '/bucket-list', label: 'Bucket list' },
  { to: '/map', label: 'Map' },
]

/**
 * Logged-in shell. The nav is a bottom bar on iPhone and a floating pill on laptop
 * (see .nav in global.css). During the anniversary week there is no nav at all.
 */
export default function Layout() {
  const mode = useSiteMode()
  const { signOut } = useAuth()

  return (
    <div className="app">
      <main className="app-main">
        <Outlet />
      </main>
      {mode === 'regular' && (
        <nav className="nav" aria-label="Main">
          {REGULAR_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === '/'} className="nav-link">
              {link.label}
            </NavLink>
          ))}
          <button type="button" className="nav-link" onClick={signOut}>
            Log out
          </button>
        </nav>
      )}
    </div>
  )
}

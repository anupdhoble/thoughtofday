import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Clock, Compass, Heart, House, LayoutGrid, Search, Settings as Gear } from 'lucide-react';
import { useAuth } from '../state/AuthContext.tsx';
import { useTheme } from '../state/theme.ts';
import { useUserData } from '../state/UserDataContext.tsx';
import { Avatar } from './Avatar.tsx';

const NAV = [
  { to: '/', label: 'Home', icon: House },
  { to: '/explore/', label: 'Explore', icon: Compass },
  { to: '/categories/', label: 'Categories', icon: LayoutGrid },
  { to: '/favorites/', label: 'Favorites', icon: Heart },
  { to: '/history/', label: 'History', icon: Clock },
];

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Daily Thought, home">
      <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width={30} height={30} />
      <span className="quote text-[1.375rem] leading-none font-medium">Daily Thought</span>
    </Link>
  );
}

export function Layout() {
  const { user, busy, signIn } = useAuth();
  const { isAdmin } = useUserData();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useTheme();

  useEffect(() => {
    window.scrollTo(0, 0);
    const name = pathname.replaceAll('/', '');
    document.title = name ? `${name[0]!.toUpperCase()}${name.slice(1)} · Daily Thought` : 'Daily Thought';
  }, [pathname]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-[76rem] flex-col px-4 sm:px-8">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-card focus:p-3">Skip to content</a>
      <header className="flex h-18 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
          {[...NAV, ...(isAdmin ? [{ to: '/manage/', label: 'Manage' }] : [])].map(({ to, label }) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) =>
              `border-b-2 py-1 text-[0.9375rem] transition-colors ${isActive ? 'border-gold text-ink' : 'border-transparent text-soft hover:text-ink'}`}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-0.5">
          <button className="icon-btn" aria-label="Search" onClick={() => navigate('/explore/', { state: { focus: true } })}><Search size={19} /></button>
          <Link to="/settings/" className="icon-btn" aria-label="Settings"><Gear size={19} /></Link>
          {user ? (
            <Link to="/settings/" className="ml-2" aria-label={`Account: ${user.name}`}><Avatar account={user} size={34} /></Link>
          ) : (
            <button className="btn btn-quiet ml-2 min-h-9.5 px-4 text-sm" disabled={busy} onClick={() => void signIn()}>{busy ? 'Signing in…' : 'Sign in'}</button>
          )}
        </div>
      </header>

      <main id="main" className="flex-1 pt-2 pb-32 md:pb-20"><Outlet /></main>

      <footer className="hidden items-baseline justify-between gap-6 border-t border-line py-6 text-sm text-soft md:flex">
        <p>Book texts from <a className="link" href="https://standardebooks.org" target="_blank" rel="noreferrer">Standard Ebooks</a>. Inspirational quotes provided by <a className="link" href="https://zenquotes.io/" target="_blank" rel="noreferrer">ZenQuotes API</a>.</p>
        <Link className="link" to="/settings/#sources">Where quotes come from</Link>
      </footer>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="flex">
          {NAV.map(({ to, label, icon: Icon }) => (
            <li key={to} className="flex-1">
              <NavLink to={to} end={to === '/'} className={({ isActive }) => `flex flex-col items-center gap-1 py-2.5 text-[0.6875rem] ${isActive ? 'text-gold' : 'text-soft'}`}>
                <Icon size={20} aria-hidden />{label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

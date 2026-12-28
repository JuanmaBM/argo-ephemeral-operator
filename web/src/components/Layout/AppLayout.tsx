import { useEffect, useState, ReactNode } from 'react';
import { NavLink, Link } from 'react-router-dom';
import catIcon from '../../catcss-icon.svg';
import { demo } from '../../api/demo';
import { Commands } from '../Commands';
import { Icon } from '../Icon';
import { Feedback } from '../Feedback';
import { CreateAppModal } from '../CreateAppModal/CreateAppModal';
export function AppLayout({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(document.documentElement.dataset.catTheme === 'dark');
  const [open, setOpen] = useState<'commands' | 'create' | null>(null);
  function theme() {
    const value = dark ? 'light' : 'dark';
    document.documentElement.dataset.catTheme = value;
    localStorage.setItem('argo-theme', value);
    setDark(!dark);
  }
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !e.repeat) {
        e.preventDefault();
        if (!document.querySelector('dialog[open]')) setOpen('commands');
      }
    }
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, []);
  return (
    <>
      <a
        href="#main"
        className="skip"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        Skip to content
      </a>
      <header>
        <div className="shell cat-toolbar">
          <Link className="word" to="/environments">
            <img src={import.meta.env.BASE_URL + 'logo.png'} width="44" height="33" alt="" />
            Argo <span>Ephemeral</span>
          </Link>
          <nav className="cat-toolbar">
            <NavLink to="/environments">
              <Icon name="layers" />
              Environments
            </NavLink>
            <NavLink to="/settings">
              <Icon name="settings" />
              Settings
            </NavLink>
          </nav>
          <button
            className="launcher"
            aria-label="Jump to… Ctrl K"
            aria-keyshortcuts="Control+k Meta+k"
            onClick={() => setOpen('commands')}
          >
            <Icon name="search" />
            <span>Jump to…</span>
            <kbd>Ctrl K</kbd>
          </button>
          {demo && <small className="demo">Local demo</small>}
          <button className="icon" aria-label="Dark mode" aria-pressed={dark} onClick={theme}>
            <Icon name={dark ? 'sun' : 'moon'} size={19} />
          </button>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="shell">
        {children}
      </main>
      <footer className="shell app-credit">
        <a href="https://catcss.org/" target="_blank" rel="noopener noreferrer">
          <img src={catIcon} width="20" height="18" alt="" />
          <span>
            Built with <strong>CatCSS</strong>
          </span>
        </a>
      </footer>
      <Feedback />
      {open === 'commands' && (
        <Commands close={() => setOpen(null)} theme={theme} create={() => setOpen('create')} />
      )}
      {open === 'create' && <CreateAppModal onClose={() => setOpen(null)} />}
    </>
  );
}

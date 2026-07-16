import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';

import { AppIcon } from '../ui/AppIcon';

type ThemeChoice = 'light' | 'dark';

const THEME_STORAGE_KEY = 'climb-app:theme:v1';

function getSystemTheme(): ThemeChoice {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return 'light';
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getInitialTheme(): ThemeChoice {
  if (typeof window === 'undefined') {
    return 'light';
  }

  try {
    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);

    if (storedTheme === 'light' || storedTheme === 'dark') {
      return storedTheme;
    }
  } catch {
    return getSystemTheme();
  }

  return getSystemTheme();
}

export function AppShell() {
  const [theme, setTheme] = useState<ThemeChoice>(getInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Local storage can be unavailable in restricted WebViews.
    }
  }, [theme]);

  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <div className="app-shell">
      <header className="app-header">
        <NavLink to="/" className="brand" aria-label="Accueil Grimpe Session">
          <span className="brand-mark" aria-hidden="true">
            <AppIcon name="climb" />
          </span>
          <span>
            <span className="brand-title">Grimpe Session</span>
            <span className="brand-subtitle">Entraînement escalade</span>
          </span>
        </NavLink>
        <nav className="top-nav" aria-label="Navigation principale">
          <NavLink to="/">Générer</NavLink>
          <NavLink to="/favoris">Favoris</NavLink>
          <button
            type="button"
            className="theme-toggle"
            aria-label={nextTheme === 'dark' ? 'Passer au thème sombre' : 'Passer au thème clair'}
            title={nextTheme === 'dark' ? 'Thème sombre' : 'Thème clair'}
            onClick={() => setTheme(nextTheme)}
          >
            <AppIcon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
        </nav>
      </header>

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}

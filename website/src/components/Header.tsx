import React, { useEffect, useState } from 'react';
import { Download, Menu, Moon, Sun, X } from 'lucide-react';
import { Link, useRouter } from '../router/RouterContext';
import { BrandMark } from './BrandMark';

export type ThemeMode = 'dark' | 'light';

export interface HeaderProps {
  readonly theme: ThemeMode;
  readonly onToggleTheme: () => void;
}

interface NavItem {
  readonly to: string;
  readonly label: string;
}

const NAV_ITEMS: readonly NavItem[] = [
  { to: '/product', label: 'JSONDesk' },
  { to: '/pdfkit', label: 'PDFKit' },
  { to: '/features', label: 'Features' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/download', label: 'Download' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

export function Header({ theme, onToggleTheme }: HeaderProps): React.ReactElement {
  const { path } = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [path]);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="brand-link" aria-label="Nufil Labs — JSONDesk & PDFKit Home">
          <BrandMark size={32} />
          <span className="brand-text">
            <span className="brand-product">Nufil Labs</span>
            <span className="brand-studio">JSONDesk · PDFKit</span>
          </span>
        </Link>

        <nav className="desktop-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = path === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`nav-link${isActive ? ' nav-link-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <Link to="/download" className="btn btn-primary btn-sm header-download-btn">
            <Download size={15} aria-hidden="true" />
            Download
          </Link>

          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {drawerOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      <div
        id="mobile-nav-drawer"
        className={`mobile-drawer${drawerOpen ? ' mobile-drawer-open' : ''}`}
      >
        <nav className="mobile-nav-list" aria-label="Mobile navigation">
          <Link
            to="/"
            className={`mobile-nav-link${path === '/' ? ' nav-link-active' : ''}`}
            aria-current={path === '/' ? 'page' : undefined}
          >
            Home
          </Link>
          {NAV_ITEMS.map((item) => {
            const isActive = path === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`mobile-nav-link${isActive ? ' nav-link-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <Link to="/download" className="btn btn-primary btn-full">
          <Download size={16} aria-hidden="true" />
          Download Nufil Labs Apps for macOS
        </Link>
      </div>
    </header>
  );
}

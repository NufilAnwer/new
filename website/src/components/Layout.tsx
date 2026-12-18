import React, { useEffect } from 'react';
import { Footer } from './Footer';
import { Header, type ThemeMode } from './Header';

export interface LayoutProps {
  readonly title: string;
  readonly description: string;
  readonly theme: ThemeMode;
  readonly onToggleTheme: () => void;
  readonly children: React.ReactNode;
}

export function Layout({
  title,
  description,
  theme,
  onToggleTheme,
  children,
}: LayoutProps): React.ReactElement {
  useEffect(() => {
    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', description);
    }
  }, [title, description]);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Header theme={theme} onToggleTheme={onToggleTheme} />
      <main id="main-content" className="main-content">
        {children}
      </main>
      <Footer />
    </div>
  );
}

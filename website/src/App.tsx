import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Download } from 'lucide-react';
import { Layout } from './components/Layout';
import type { ThemeMode } from './components/Header';
import { siteConfig, type SiteConfig } from './config/siteConfig';
import { Link, RouterProvider, useRouter } from './router/RouterContext';
import { ContactPage } from './pages/ContactPage';
import { DownloadPage } from './pages/DownloadPage';
import { FaqPage } from './pages/FaqPage';
import { FeaturesPage } from './pages/FeaturesPage';
import { HomePage } from './pages/HomePage';
import { PricingPage } from './pages/PricingPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { ProductPage } from './pages/ProductPage';
import { RefundPage } from './pages/RefundPage';
import { TermsPage } from './pages/TermsPage';

const THEME_STORAGE_KEY = 'jsondesk-website-theme';

interface RouteMeta {
  readonly title: string;
  readonly description: string;
}

const ROUTE_META: Record<string, RouteMeta> = {
  '/': {
    title: 'JSONDesk by Nufil Labs — Your JSON workflow, beautifully simplified.',
    description:
      'Format, validate, inspect, and compare JSON files in one fast, local-first desktop application.',
  },
  '/product': {
    title: 'Product Overview — JSONDesk by Nufil Labs',
    description:
      'Discover JSONDesk’s offline-first macOS architecture built with Tauri 2, zero cloud uploads, and Free vs Pro workflows.',
  },
  '/features': {
    title: 'Features — JSONDesk by Nufil Labs',
    description:
      'Explore JSONDesk’s JSON Editor, RFC 8259 Validator, Interactive Tree Viewer, Structural Compare, Workspaces, Settings, and Privacy.',
  },
  '/pricing': {
    title: 'Pricing — JSONDesk by Nufil Labs',
    description:
      'JSONDesk Free ($0 forever, offline) and JSONDesk Pro ($9.99 one-time purchase via Polar Merchant of Record).',
  },
  '/download': {
    title: 'Download for macOS — JSONDesk by Nufil Labs',
    description:
      'Download JSONDesk native .dmg installers for Apple Silicon and Intel Macs with SHA-256 checksums.',
  },
  '/faq': {
    title: 'FAQ — JSONDesk by Nufil Labs',
    description:
      'Answers on JSONDesk offline privacy, Free vs Pro features, Polar one-time purchase, macOS support, and refunds.',
  },
  '/contact': {
    title: 'Contact — Nufil Labs',
    description:
      'Contact Nufil Labs directly via email or build a formatted bug report or feature request for JSONDesk.',
  },
  '/privacy': {
    title: 'Privacy Policy — JSONDesk by Nufil Labs',
    description:
      'Learn how JSONDesk keeps your JSON documents strictly local and how optional Polar license activation works.',
  },
  '/terms': {
    title: 'Terms of Service — JSONDesk by Nufil Labs',
    description:
      'Terms of Service and software license grant for JSONDesk Free and JSONDesk Pro by Nufil Labs.',
  },
  '/refund': {
    title: 'Refund Policy — JSONDesk by Nufil Labs',
    description:
      'Fair 14-day refund policy for JSONDesk Pro purchases processed through Polar Merchant of Record.',
  },
};

function readInitialTheme(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return 'dark';
}

function NotFoundView(): React.ReactElement {
  return (
    <section className="section">
      <div className="container-narrow" style={{ textAlign: 'center' }}>
        <span className="badge badge-warning">404 · Page Not Found</span>
        <h1 className="page-title" style={{ marginTop: 14 }}>
          We couldn&apos;t find that page.
        </h1>
        <p className="page-lead" style={{ margin: '0 auto 28px' }}>
          The link may be outdated or mistyped. Head back to the JSONDesk homepage or jump straight
          to the macOS download page.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
          <Link to="/" className="btn btn-primary">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to Home
          </Link>
          <Link to="/download" className="btn btn-secondary">
            <Download size={16} aria-hidden="true" />
            Download for macOS
          </Link>
        </div>
      </div>
    </section>
  );
}

interface RoutedAppProps {
  readonly config: SiteConfig;
}

function RoutedApp({ config }: RoutedAppProps): React.ReactElement {
  const { path } = useRouter();
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const meta = ROUTE_META[path] ?? {
    title: 'Page Not Found — JSONDesk by Nufil Labs',
    description: 'The requested page could not be found on the Nufil Labs JSONDesk website.',
  };

  let page: React.ReactElement;
  switch (path) {
    case '/':
      page = <HomePage />;
      break;
    case '/product':
      page = <ProductPage />;
      break;
    case '/features':
      page = <FeaturesPage />;
      break;
    case '/pricing':
      page = <PricingPage config={config} />;
      break;
    case '/download':
      page = <DownloadPage config={config} />;
      break;
    case '/faq':
      page = <FaqPage />;
      break;
    case '/contact':
      page = <ContactPage />;
      break;
    case '/privacy':
      page = <PrivacyPage />;
      break;
    case '/terms':
      page = <TermsPage />;
      break;
    case '/refund':
      page = <RefundPage />;
      break;
    default:
      page = <NotFoundView />;
      break;
  }

  return (
    <Layout
      title={meta.title}
      description={meta.description}
      theme={theme}
      onToggleTheme={handleToggleTheme}
    >
      {page}
    </Layout>
  );
}

export interface AppProps {
  readonly initialPath?: string;
  readonly config?: SiteConfig;
}

export function App({ initialPath, config = siteConfig }: AppProps): React.ReactElement {
  return (
    <RouterProvider initialPath={initialPath}>
      <RoutedApp config={config} />
    </RouterProvider>
  );
}

export default App;

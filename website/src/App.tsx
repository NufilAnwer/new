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
import { PdfKitPage } from './pages/PdfKitPage';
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
    title: 'JSONDesk by Nufil Labs & PDFKit — Local-First macOS Desktop Apps',
    description:
      'Discover JSONDesk ($9.99 Pro) and PDFKit ($14.99 Pro) by Nufil Labs — fast, local-first macOS desktop apps with zero cloud uploads.',
  },
  '/product': {
    title: 'Product Overview — JSONDesk by Nufil Labs',
    description:
      'Discover JSONDesk’s offline-first macOS architecture built with Tauri 2, zero cloud uploads, and Free vs Pro workflows.',
  },
  '/pdfkit': {
    title: 'PDFKit — Nufil Labs',
    description:
      'Everything you need to organize, edit, and manage PDFs in one fast, local-first macOS desktop application. 8 Free tools and 13 Pro tools ($14.99 one-time).',
  },
  '/features': {
    title: 'Features — JSONDesk & PDFKit by Nufil Labs',
    description:
      'Explore all capabilities of JSONDesk and PDFKit: JSON editing, validation, tree viewing, structural compare, and local-first PDF editing and batch tools.',
  },
  '/pricing': {
    title: 'Pricing — JSONDesk & PDFKit by Nufil Labs',
    description:
      'Transparent one-time pricing via Polar Merchant of Record: JSONDesk Free ($0) / Pro ($9.99) and PDFKit Free ($0) / Pro ($14.99).',
  },
  '/download': {
    title: 'Download for macOS — JSONDesk & PDFKit by Nufil Labs',
    description:
      'Download native macOS .dmg installers for JSONDesk and PDFKit (Apple Silicon & Intel) with SHA-256 checksums.',
  },
  '/faq': {
    title: 'FAQ — JSONDesk & PDFKit by Nufil Labs',
    description:
      'Answers on offline privacy, Free vs Pro features, Polar one-time purchases, macOS support, and refunds.',
  },
  '/contact': {
    title: 'Contact — Nufil Labs',
    description:
      'Contact Nufil Labs directly via email or build a formatted bug report or feature request.',
  },
  '/privacy': {
    title: 'Privacy Policy — Nufil Labs',
    description:
      'Learn how JSONDesk and PDFKit keep your documents strictly local and how optional Polar license activation works.',
  },
  '/terms': {
    title: 'Terms of Service — Nufil Labs',
    description:
      'Terms of Service and software license grant for Nufil Labs desktop applications.',
  },
  '/refund': {
    title: 'Refund Policy — Nufil Labs',
    description:
      'Fair 14-day refund policy for Pro purchases processed through Polar Merchant of Record.',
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
          The link may be outdated or mistyped. Head back to the Nufil Labs homepage or jump
          straight to the macOS download center.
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
    title: 'Page Not Found — Nufil Labs',
    description: 'The requested page could not be found on the Nufil Labs website.',
  };

  let page: React.ReactElement;
  switch (path) {
    case '/':
      page = <HomePage />;
      break;
    case '/product':
      page = <ProductPage />;
      break;
    case '/pdfkit':
      page = <PdfKitPage />;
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

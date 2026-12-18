import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export interface RouterContextValue {
  readonly path: string;
  readonly navigate: (to: string) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

export function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') {
    return '/';
  }
  const withoutTrailing = pathname.replace(/\/+$/, '');
  return withoutTrailing.startsWith('/') ? withoutTrailing : `/${withoutTrailing}`;
}

export interface RouterProviderProps {
  readonly initialPath?: string;
  readonly children: React.ReactNode;
}

export function RouterProvider({ initialPath, children }: RouterProviderProps): React.ReactElement {
  const [path, setPath] = useState<string>(() => {
    if (initialPath) {
      return normalizePathname(initialPath);
    }
    return normalizePathname(window.location.pathname);
  });

  useEffect(() => {
    const handlePopState = () => {
      setPath(normalizePathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const [rawPath, hashPart] = to.split('#');
    const normalized = normalizePathname(rawPath ?? '/');
    const fullTarget = hashPart ? `${normalized}#${hashPart}` : normalized;

    if (window.location.pathname !== normalized || (hashPart && window.location.hash !== `#${hashPart}`)) {
      window.history.pushState({}, '', fullTarget);
    }
    setPath(normalized);

    if (hashPart) {
      window.requestAnimationFrame(() => {
        const el = document.getElementById(hashPart);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      });
    } else if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const value = useMemo<RouterContextValue>(() => ({ path, navigate }), [path, navigate]);

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used inside RouterProvider');
  }
  return ctx;
}

export interface LinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  readonly to: string;
}

export function Link({ to, onClick, children, ...rest }: LinkProps): React.ReactElement {
  const { navigate } = useRouter();

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) {
      onClick(event);
    }
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey ||
      rest.target === '_blank'
    ) {
      return;
    }
    event.preventDefault();
    navigate(to);
  };

  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}

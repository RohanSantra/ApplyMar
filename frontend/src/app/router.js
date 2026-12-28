import { useEffect, useState } from 'react';

export function currentPath() {
  const hashPath = window.location.hash.replace(/^#/, '');
  if (hashPath) return hashPath.split('?')[0] || '/';
  if (window.location.pathname === '/oauth-success') return '/oauth-success';
  if (window.location.pathname === '/oauth-error') return '/oauth-error';
  return '/';
}

export function navigate(path, replace = false) {
  const target = `#${path.startsWith('/') ? path : `/${path}`}`;
  if (replace) window.history.replaceState(null, '', target);
  else window.location.hash = target;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function useCurrentPath() {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const sync = () => setPath(currentPath());
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);
  return path;
}

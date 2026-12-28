import { useCallback, useEffect, useRef, useState } from 'react';

export function useResource(loader, key = '') {
  const loaderRef = useRef(loader);
  const [version, setVersion] = useState(0);
  const [state, setState] = useState({ data: null, error: null, loading: true });
  loaderRef.current = loader;

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: null }));
    Promise.resolve().then(() => loaderRef.current()).then((data) => {
      if (active) setState({ data, error: null, loading: false });
    }).catch((error) => {
      if (active) setState((current) => ({ ...current, error, loading: false }));
    });
    return () => { active = false; };
  }, [key, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  return { ...state, reload, setData: (data) => setState((current) => ({ ...current, data })) };
}

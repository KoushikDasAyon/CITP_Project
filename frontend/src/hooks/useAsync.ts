// Runs an asynchronous function (a call to the business layer) and keeps its state:
// loading, data or error. reload() runs it again. A late answer from an old call is ignored.
import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../data/http';

export interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  status: number | null;    // HTTP status of the error, e.g. 404
  reload: () => void;
}

export function useAsync<T>(load: () => Promise<T>, deps: unknown[]): AsyncState<T> {
  const [state, setState] = useState<Omit<AsyncState<T>, 'reload'>>({
    data: null, loading: true, error: null, status: null,
  });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null, status: null }));
    load().then(
      (data) => { if (!cancelled) setState({ data, loading: false, error: null, status: null }); },
      (e: unknown) => {
        if (cancelled) return;
        const known = e instanceof ApiError;
        setState({ data: null, loading: false, error: known ? e.message : 'Something went wrong.', status: known ? e.status : null });
      },
    );
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { ...state, reload };
}

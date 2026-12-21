// The current page number lives in the URL (?page=2), so the browser's back button and
// bookmarks work for lists.
import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

export function usePageParam(): [number, (page: number) => void] {
  const [params, setParams] = useSearchParams();
  const raw = Number(params.get('page'));
  const page = Number.isInteger(raw) && raw >= 1 ? raw : 1;

  const setPage = useCallback((next: number) => {
    setParams((old) => {
      const copy = new URLSearchParams(old);
      copy.set('page', String(next));
      return copy;
    });
    window.scrollTo({ top: 0 });
  }, [setParams]);

  return [page, setPage];
}

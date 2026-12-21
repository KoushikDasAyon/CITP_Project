// A small paged list inside a page (cast, similar titles, co-players, words).
// It keeps its own page number. Use key={id} where it is used, so it starts at page 1 for a new id.
import { useState, type ReactNode } from 'react';
import type { Paged } from '../logic/models';
import { useAsync } from '../hooks/useAsync';
import { Async } from './Async';
import { Pager } from './Pager';

interface Props<T> {
  heading: string;
  load: (page: number) => Promise<Paged<T>>;
  render: (items: T[]) => ReactNode;
  emptyText: string;
}

export function PagedSection<T>({ heading, load, render, emptyText }: Props<T>) {
  const [page, setPage] = useState(1);
  const state = useAsync(() => load(page), [page]);
  return (
    <section className="mt-4">
      <h2 className="h4">{heading}</h2>
      <Async state={state}>
        {(data) => data.items.length === 0 ? <p className="text-muted">{emptyText}</p> : (
          <>
            {render(data.items)}
            <Pager page={data.page} hasPrev={data.hasPrev} hasNext={data.hasNext} onChange={setPage} />
          </>
        )}
      </Async>
    </section>
  );
}

import { movieService } from '../logic/movieService';
import { useAsync } from '../hooks/useAsync';
import { usePageParam } from '../hooks/usePageParam';
import { Async } from '../components/Async';
import { Pager } from '../components/Pager';
import { TitleList } from '../components/TitleList';

export function TitlesPage() {
  const [page, setPage] = usePageParam();
  const state = useAsync(() => movieService.browseTitles(page), [page]);
  return (
    <>
      <h1 className="h3 mb-3">Titles</h1>
      <Async state={state}>
        {(data) => (
          <>
            <TitleList titles={data.items} />
            <Pager page={data.page} hasPrev={data.hasPrev} hasNext={data.hasNext} onChange={setPage} />
          </>
        )}
      </Async>
    </>
  );
}

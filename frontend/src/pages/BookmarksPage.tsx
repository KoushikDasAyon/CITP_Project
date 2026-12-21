// My bookmarks (route /bookmarks?tab=titles|names): two tabs, each with its own paged list.
import { Button, ListGroup, Tab, Tabs } from 'react-bootstrap';
import { Link, useSearchParams } from 'react-router-dom';
import { accountService } from '../logic/accountService';
import { useAsync } from '../hooks/useAsync';
import { usePageParam } from '../hooks/usePageParam';
import { Async } from '../components/Async';
import { Pager } from '../components/Pager';

type Kind = 'titles' | 'names';

function BookmarkList({ kind }: { kind: Kind }) {
  const [page, setPage] = usePageParam();
  const state = useAsync(
    () => (kind === 'titles'
      ? accountService.titleBookmarks(page).then((p) => ({ ...p, items: p.items.map((b) => ({ id: b.item.id, label: b.item.title, note: b.note, saved: b.savedText })) }))
      : accountService.personBookmarks(page).then((p) => ({ ...p, items: p.items.map((b) => ({ id: b.item.id, label: b.item.name, note: b.note, saved: b.savedText })) }))),
    [kind, page]);

  return (
    <Async state={state}>
      {(data) => data.items.length === 0 ? <p className="text-muted">Nothing bookmarked yet.</p> : (
        <>
          <ListGroup>
            {data.items.map((b) => (
              <ListGroup.Item key={b.id} className="d-flex justify-content-between align-items-start gap-2">
                <div>
                  <Link to={`/${kind === 'titles' ? 'titles' : 'names'}/${b.id}`}>{b.label}</Link>
                  {b.note && <div>{b.note}</div>}
                  <small className="text-muted">Saved {b.saved}</small>
                </div>
                <Button size="sm" variant="outline-danger"
                        onClick={async () => { await accountService.removeBookmark(kind, b.id); state.reload(); }}>
                  Remove
                </Button>
              </ListGroup.Item>
            ))}
          </ListGroup>
          <Pager page={data.page} hasPrev={data.hasPrev} hasNext={data.hasNext} onChange={setPage} />
        </>
      )}
    </Async>
  );
}

export function BookmarksPage() {
  const [params, setParams] = useSearchParams();
  const tab: Kind = params.get('tab') === 'names' ? 'names' : 'titles';
  return (
    <>
      <h1 className="h3 mb-3">My bookmarks</h1>
      <Tabs activeKey={tab} onSelect={(k) => setParams({ tab: k ?? 'titles' })} className="mb-3" id="bookmark-tabs">
        <Tab eventKey="titles" title="Titles">{tab === 'titles' && <BookmarkList kind="titles" />}</Tab>
        <Tab eventKey="names" title="Persons">{tab === 'names' && <BookmarkList kind="names" />}</Tab>
      </Tabs>
    </>
  );
}

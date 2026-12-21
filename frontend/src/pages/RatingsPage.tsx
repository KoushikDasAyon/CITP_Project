// My ratings (route /ratings).
import { Badge, Button, ListGroup } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { accountService } from '../logic/accountService';
import { useAsync } from '../hooks/useAsync';
import { usePageParam } from '../hooks/usePageParam';
import { Async } from '../components/Async';
import { Pager } from '../components/Pager';

export function RatingsPage() {
  const [page, setPage] = usePageParam();
  const state = useAsync(() => accountService.myRatings(page), [page]);
  return (
    <>
      <h1 className="h3 mb-3">My ratings</h1>
      <Async state={state}>
        {(data) => data.items.length === 0 ? <p className="text-muted">You have not rated any title yet.</p> : (
          <>
            <ListGroup>
              {data.items.map((r) => (
                <ListGroup.Item key={r.title.id} className="d-flex justify-content-between align-items-center gap-2">
                  <div>
                    <Link to={`/titles/${r.title.id}`}>{r.title.title}</Link>
                    <small className="d-block text-muted">Rated {r.dateText}</small>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <Badge bg="primary" pill>{r.value} / 10</Badge>
                    <Button size="sm" variant="outline-danger"
                            onClick={async () => { await accountService.removeRating(r.title.id); state.reload(); }}>
                      Remove
                    </Button>
                  </div>
                </ListGroup.Item>
              ))}
            </ListGroup>
            <Pager page={data.page} hasPrev={data.hasPrev} hasNext={data.hasNext} onChange={setPage} />
          </>
        )}
      </Async>
    </>
  );
}

// My search history (route /history).
import { useState } from 'react';
import { Button, ListGroup } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { accountService } from '../logic/accountService';
import { useAsync } from '../hooks/useAsync';
import { usePageParam } from '../hooks/usePageParam';
import { Async } from '../components/Async';
import { ConfirmModal } from '../components/ConfirmModal';
import { Pager } from '../components/Pager';

export function HistoryPage() {
  const [page, setPage] = usePageParam();
  const state = useAsync(() => accountService.history(page), [page]);
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">Search history</h1>
        <Button variant="outline-danger" size="sm" onClick={() => setConfirmClear(true)}
                disabled={!state.data || state.data.items.length === 0}>Clear all</Button>
      </div>
      <Async state={state}>
        {(data) => data.items.length === 0 ? <p className="text-muted">No searches yet.</p> : (
          <>
            <ListGroup>
              {data.items.map((h) => (
                <ListGroup.Item key={h.id} className="d-flex justify-content-between align-items-center gap-2">
                  <div>
                    <strong>{h.kindText}:</strong> {h.rerunPath ? <Link to={h.rerunPath}>{h.text}</Link> : h.text}
                    <small className="d-block text-muted">{h.whenText}</small>
                  </div>
                  <Button size="sm" variant="outline-danger"
                          onClick={async () => { await accountService.deleteHistoryEntry(h.id); state.reload(); }}>
                    Delete
                  </Button>
                </ListGroup.Item>
              ))}
            </ListGroup>
            <Pager page={data.page} hasPrev={data.hasPrev} hasNext={data.hasNext} onChange={setPage} />
          </>
        )}
      </Async>
      <ConfirmModal show={confirmClear} title="Clear search history" confirmText="Clear all"
        body="All your saved searches will be deleted. This cannot be undone."
        onCancel={() => setConfirmClear(false)}
        onConfirm={async () => { await accountService.clearHistory(); setConfirmClear(false); state.reload(); }} />
    </>
  );
}

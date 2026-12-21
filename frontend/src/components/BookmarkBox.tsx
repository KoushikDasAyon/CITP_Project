// Bookmark a title or a person, with a short note. Works for both kinds.
import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Button, Card, Form } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../data/http';
import { accountService } from '../logic/accountService';
import { useAsync } from '../hooks/useAsync';

interface Props { kind: 'titles' | 'names'; id: string }

export function BookmarkBox({ kind, id }: Props) {
  const { user } = useAuth();
  const saved = useAsync(() => (user ? accountService.getBookmarkNote(kind, id) : Promise.resolve(null)), [kind, id, user?.username]);
  const [note, setNote] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { setNote(saved.data ?? ''); }, [saved.data]);

  if (!user) {
    return <p className="text-muted"><Link to="/login">Log in</Link> to bookmark this.</p>;
  }

  const bookmarked = saved.data !== null;

  async function run(action: () => Promise<void>, done: string) {
    setError(null); setMessage(null);
    try { await action(); setMessage(done); saved.reload(); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Something went wrong.'); }
  }

  const onSave = (e: FormEvent) => { e.preventDefault(); void run(() => accountService.saveBookmark(kind, id, note), 'Bookmark saved.'); };
  const onRemove = () => { setNote(''); void run(() => accountService.removeBookmark(kind, id), 'Bookmark removed.'); };

  return (
    <Card className="mb-3">
      <Card.Body>
        <Card.Title as="h2" className="h6">{bookmarked ? 'Bookmarked' : 'Bookmark'}</Card.Title>
        <Form onSubmit={onSave}>
          <Form.Group className="mb-2" controlId={`note-${kind}-${id}`}>
            <Form.Label className="visually-hidden">Note</Form.Label>
            <Form.Control value={note} maxLength={500} placeholder="Short note (optional)"
                          onChange={(e) => setNote(e.target.value)} />
          </Form.Group>
          <Button type="submit" size="sm" className="me-2">{bookmarked ? 'Save note' : 'Add bookmark'}</Button>
          {bookmarked && <Button type="button" size="sm" variant="outline-danger" onClick={onRemove}>Remove</Button>}
        </Form>
        {message && <Alert variant="success" className="mt-2 mb-0 py-1">{message}</Alert>}
        {error && <Alert variant="danger" className="mt-2 mb-0 py-1">{error}</Alert>}
      </Card.Body>
    </Card>
  );
}

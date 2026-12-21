// The user's own rating of a title: buttons 1 to 10, and a button to withdraw the rating.
import { useState } from 'react';
import { Alert, Button, ButtonGroup, Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../data/http';
import { accountService } from '../logic/accountService';
import { useAsync } from '../hooks/useAsync';

interface Props { tconst: string; onChanged: () => void }

export function RatingBox({ tconst, onChanged }: Props) {
  const { user } = useAuth();
  const mine = useAsync(() => (user ? accountService.myRatingOf(tconst) : Promise.resolve(null)), [tconst, user?.username]);
  const [error, setError] = useState<string | null>(null);

  if (!user) return <p className="text-muted"><Link to="/login">Log in</Link> to rate this title.</p>;

  async function run(action: () => Promise<void>) {
    setError(null);
    try { await action(); mine.reload(); onChanged(); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Something went wrong.'); }
  }

  return (
    <Card className="mb-3">
      <Card.Body>
        <Card.Title as="h2" className="h6">Your rating{mine.data ? `: ${mine.data}` : ''}</Card.Title>
        <ButtonGroup size="sm" aria-label="Rate from 1 to 10" className="flex-wrap">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <Button key={n} variant={mine.data === n ? 'primary' : 'outline-primary'}
                    onClick={() => run(() => accountService.rate(tconst, n))}>{n}</Button>
          ))}
        </ButtonGroup>
        {mine.data !== null && (
          <div className="mt-2">
            <Button size="sm" variant="outline-danger" onClick={() => run(() => accountService.removeRating(tconst))}>
              Remove my rating
            </Button>
          </div>
        )}
        {error && <Alert variant="danger" className="mt-2 mb-0 py-1">{error}</Alert>}
      </Card.Body>
    </Card>
  );
}

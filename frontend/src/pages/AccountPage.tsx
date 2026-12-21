// My account (route /account): change e-mail, delete the account.
import { useState, type FormEvent } from 'react';
import { Alert, Button, Card, Form } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../data/http';
import { accountService } from '../logic/accountService';
import { validateEmail } from '../logic/validators';
import { ConfirmModal } from '../components/ConfirmModal';

export function AccountPage() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(user?.email ?? '');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const problems = validateEmail(email);
    if (problems.length > 0) { setError(problems[0]); return; }
    try {
      setUser(await accountService.updateEmail(email));
      setError(null); setMessage('E-mail address saved.');
    } catch (err) { setError(err instanceof ApiError ? err.message : 'Something went wrong.'); }
  }

  async function onDelete() {
    try {
      await accountService.deleteAccount();
      logout();
      navigate('/', { replace: true });
    } catch (err) {
      setConfirmDelete(false);
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    }
  }

  return (
    <div style={{ maxWidth: 520 }}>
      <h1 className="h3 mb-3">My account</h1>
      <p>User name: <strong>{user?.username}</strong></p>
      {message && <Alert variant="success">{message}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}
      <Form onSubmit={onSave} className="mb-4" noValidate>
        <Form.Group className="mb-2" controlId="acc-email">
          <Form.Label>E-mail</Form.Label>
          <Form.Control type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Form.Group>
        <Button type="submit">Save e-mail</Button>
      </Form>
      <Card border="danger">
        <Card.Body>
          <Card.Title as="h2" className="h6">Delete account</Card.Title>
          <Card.Text>Deletes your user, bookmarks, ratings and search history. Your ratings are taken back from the averages of the titles.</Card.Text>
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>Delete my account</Button>
        </Card.Body>
      </Card>
      <ConfirmModal show={confirmDelete} title="Delete account" confirmText="Delete my account"
        body="Are you sure? This cannot be undone." onCancel={() => setConfirmDelete(false)} onConfirm={onDelete} />
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { Alert, Button, Form } from 'react-bootstrap';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../data/http';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { from?: string; message?: string } | null;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null); setBusy(true);
    try {
      await login(username, password);
      navigate(state?.from ?? '/', { replace: true });   // back to where the user came from
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally { setBusy(false); }
  }

  return (
    <div style={{ maxWidth: 420 }} className="mx-auto">
      <h1 className="h3 mb-3">Log in</h1>
      {state?.message && <Alert variant="success">{state.message}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}
      <Form onSubmit={onSubmit}>
        <Form.Group className="mb-3" controlId="login-user">
          <Form.Label>User name</Form.Label>
          <Form.Control value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
        </Form.Group>
        <Form.Group className="mb-3" controlId="login-pass">
          <Form.Label>Password</Form.Label>
          <Form.Control type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </Form.Group>
        <Button type="submit" disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</Button>
      </Form>
      <p className="mt-3">No account yet? <Link to="/register">Register</Link></p>
    </div>
  );
}

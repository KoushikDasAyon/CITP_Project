import { useState, type FormEvent } from 'react';
import { Alert, Button, Form } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../data/http';
import { accountService } from '../logic/accountService';
import { validateRegistration } from '../logic/validators';

export function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const set = (field: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [field]: e.target.value });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const found = validateRegistration(form);         // business rules first, no request if wrong
    setProblems(found);
    if (found.length > 0) return;
    setBusy(true);
    try {
      await accountService.register(form.username, form.email, form.password);
      navigate('/login', { state: { message: 'Your account was created. Please log in.' } });
    } catch (err) {
      setProblems([err instanceof ApiError ? err.message : 'Something went wrong.']);
    } finally { setBusy(false); }
  }

  return (
    <div style={{ maxWidth: 420 }} className="mx-auto">
      <h1 className="h3 mb-3">Register</h1>
      {problems.length > 0 && (
        <Alert variant="danger"><ul className="mb-0">{problems.map((p) => <li key={p}>{p}</li>)}</ul></Alert>
      )}
      <Form onSubmit={onSubmit} noValidate>
        <Form.Group className="mb-3" controlId="reg-user">
          <Form.Label>User name</Form.Label>
          <Form.Control value={form.username} onChange={set('username')} autoComplete="username" />
        </Form.Group>
        <Form.Group className="mb-3" controlId="reg-email">
          <Form.Label>E-mail</Form.Label>
          <Form.Control type="email" value={form.email} onChange={set('email')} autoComplete="email" />
        </Form.Group>
        <Form.Group className="mb-3" controlId="reg-pass">
          <Form.Label>Password</Form.Label>
          <Form.Control type="password" value={form.password} onChange={set('password')} autoComplete="new-password" />
          <Form.Text>At least 8 characters.</Form.Text>
        </Form.Group>
        <Button type="submit" disabled={busy}>{busy ? 'Creating...' : 'Create account'}</Button>
      </Form>
      <p className="mt-3">Already registered? <Link to="/login">Log in</Link></p>
    </div>
  );
}

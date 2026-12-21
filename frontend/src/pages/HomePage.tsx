import { useState, type FormEvent } from 'react';
import { Button, Form, InputGroup } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';

export function HomePage() {
  const [q, setQ] = useState('');
  const navigate = useNavigate();

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (q.trim()) navigate(`/search?mode=text&q=${encodeURIComponent(q.trim())}`);
  }

  return (
    <div className="bg-light rounded p-4 p-md-5">
      <h1 className="display-6">Find movies and the people behind them</h1>
      <p className="lead">Search titles and plots, read about cast and co-players, rate movies and keep bookmarks.</p>
      <Form onSubmit={onSubmit} className="mb-3" role="search">
        <InputGroup>
          <Form.Control aria-label="Search text" placeholder="Search in titles and plots..."
                        value={q} onChange={(e) => setQ(e.target.value)} maxLength={100} />
          <Button type="submit">Search</Button>
        </InputGroup>
        <Form.Text>Searching needs a login, so that your search history can be saved.</Form.Text>
      </Form>
      <Link to="/titles" className="btn btn-outline-primary me-2">Browse titles</Link>
      <Link to="/names" className="btn btn-outline-primary">Find a person</Link>
    </div>
  );
}

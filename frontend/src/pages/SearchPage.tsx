// Search for titles (route /search?mode=...). The whole search is stored in the URL, so a result
// page can be bookmarked and the back button works. Three kinds of search, one tab each.
import { useState, type FormEvent } from 'react';
import { Alert, Button, Col, Form, Row, Tab, Tabs } from 'react-bootstrap';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { KeywordMode } from '../data/backendApi';
import { movieService } from '../logic/movieService';
import { useAsync } from '../hooks/useAsync';
import { usePageParam } from '../hooks/usePageParam';
import { Async } from '../components/Async';
import { Pager } from '../components/Pager';
import { TitleList } from '../components/TitleList';

type Mode = 'text' | 'structured' | 'keywords';
const MODES: Mode[] = ['text', 'structured', 'keywords'];

export function SearchPage() {
  const { user, ready } = useAuth();
  const [params, setParams] = useSearchParams();
  const [page, setPage] = usePageParam();
  const rawMode = params.get('mode') as Mode;
  const mode: Mode = MODES.includes(rawMode) ? rawMode : 'text';
  const get = (key: string) => params.get(key) ?? '';

  // Controlled form fields, filled from the URL
  const [q, setQ] = useState(get('q'));
  const [fields, setFields] = useState({ title: get('title'), plot: get('plot'), characters: get('characters'), person: get('person') });
  const [kwMode, setKwMode] = useState<KeywordMode>((get('kw') as KeywordMode) || 'best');

  const hasQuery =
    (mode === 'text' && get('q') !== '') ||
    (mode === 'keywords' && get('q') !== '') ||
    (mode === 'structured' && ['title', 'plot', 'characters', 'person'].some((k) => get(k) !== ''));

  const results = useAsync(async () => {
    if (!user || !hasQuery) return null;
    if (mode === 'text') return movieService.searchText(get('q'), page);
    if (mode === 'keywords') return movieService.searchKeywords(get('q'), (get('kw') as KeywordMode) || 'best', page);
    return movieService.searchStructured(
      { title: get('title'), plot: get('plot'), characters: get('characters'), person: get('person') }, page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.toString(), user?.username]);

  const submit = (e: FormEvent, values: Record<string, string>) => {
    e.preventDefault();
    const clean = Object.fromEntries(Object.entries({ mode, ...values }).filter(([, v]) => v.trim() !== ''));
    setParams(clean);
  };

  if (!ready) return null;
  return (
    <>
      <h1 className="h3 mb-3">Search titles</h1>
      {!user && (
        <Alert variant="info">
          Searching needs a login, so that your searches can be saved in your history.{' '}
          <Link to="/login" state={{ from: '/search' }}>Log in</Link> or <Link to="/register">register</Link>.
        </Alert>
      )}

      <Tabs activeKey={mode} onSelect={(k) => setParams({ mode: k ?? 'text' })} className="mb-3" id="search-tabs">
        <Tab eventKey="text" title="Text">
          <Form onSubmit={(e) => submit(e, { q })} role="search">
            <Form.Group className="mb-2" controlId="q-text">
              <Form.Label>Text in the title or the plot</Form.Label>
              <Form.Control value={q} onChange={(e) => setQ(e.target.value)} maxLength={100} />
            </Form.Group>
            <Button type="submit" disabled={!user}>Search</Button>
          </Form>
        </Tab>

        <Tab eventKey="structured" title="Several fields">
          <Form onSubmit={(e) => submit(e, fields)} role="search">
            <Row className="g-2 mb-2">
              {(['title', 'plot', 'characters', 'person'] as const).map((f) => (
                <Col md={6} key={f}>
                  <Form.Group controlId={`f-${f}`}>
                    <Form.Label className="text-capitalize">{f === 'person' ? 'Person name' : f}</Form.Label>
                    <Form.Control value={fields[f]} maxLength={100}
                                  onChange={(e) => setFields({ ...fields, [f]: e.target.value })} />
                  </Form.Group>
                </Col>
              ))}
            </Row>
            <Form.Text className="d-block mb-2">Fill in one or more fields; empty fields are ignored.</Form.Text>
            <Button type="submit" disabled={!user}>Search</Button>
          </Form>
        </Tab>

        <Tab eventKey="keywords" title="Keywords">
          <Form onSubmit={(e) => submit(e, { q, kw: kwMode })} role="search">
            <Form.Group className="mb-2" controlId="q-kw">
              <Form.Label>Keywords (separated by spaces)</Form.Label>
              <Form.Control value={q} onChange={(e) => setQ(e.target.value)} maxLength={100} />
            </Form.Group>
            <Form.Group className="mb-2" controlId="kw-mode">
              <Form.Label>How to match</Form.Label>
              <Form.Select value={kwMode} onChange={(e) => setKwMode(e.target.value as KeywordMode)}>
                <option value="best">Best match: most keywords first</option>
                <option value="exact">Exact: all keywords must match</option>
                <option value="weighted">Weighted: important words count more</option>
              </Form.Select>
            </Form.Group>
            <Button type="submit" disabled={!user}>Search</Button>
          </Form>
        </Tab>
      </Tabs>

      {user && hasQuery && (
        <Async state={results}>
          {(data) => data && (
            <>
              <TitleList titles={data.items} />
              <Pager page={data.page} hasPrev={data.hasPrev} hasNext={data.hasNext} onChange={setPage} />
            </>
          )}
        </Async>
      )}
    </>
  );
}

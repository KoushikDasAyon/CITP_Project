// Persons (route /names?q=...&page=...): browse or search by part of a name.
import { useState, type FormEvent } from 'react';
import { Button, Form, InputGroup } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import { movieService } from '../logic/movieService';
import { useAsync } from '../hooks/useAsync';
import { usePageParam } from '../hooks/usePageParam';
import { Async } from '../components/Async';
import { Pager } from '../components/Pager';
import { PersonList } from '../components/PersonList';

export function NamesPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const [page, setPage] = usePageParam();
  const [text, setText] = useState(q);
  const state = useAsync(() => movieService.findPersons(q, page), [q, page]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setParams(text.trim() ? { q: text.trim() } : {});
  }

  return (
    <>
      <h1 className="h3 mb-3">Persons</h1>
      <Form onSubmit={onSubmit} className="mb-3" role="search">
        <InputGroup>
          <Form.Control aria-label="Part of a name" placeholder="Part of a name, e.g. Hanks"
                        value={text} onChange={(e) => setText(e.target.value)} maxLength={100} />
          <Button type="submit">Find</Button>
        </InputGroup>
      </Form>
      <Async state={state}>
        {(data) => (
          <>
            <PersonList rows={data.items.map((person) => ({ person }))} />
            <Pager page={data.page} hasPrev={data.hasPrev} hasNext={data.hasNext} onChange={setPage} />
          </>
        )}
      </Async>
    </>
  );
}

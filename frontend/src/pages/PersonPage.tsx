// One person (route /names/:nconst): picture, bookmark, co-players and typical words.
import { Badge, Col, Row } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { movieService } from '../logic/movieService';
import { useAsync } from '../hooks/useAsync';
import { Async } from '../components/Async';
import { BookmarkBox } from '../components/BookmarkBox';
import { PagedSection } from '../components/PagedSection';
import { PersonList } from '../components/PersonList';
import { PersonPhoto } from '../components/PersonPhoto';

export function PersonPage() {
  const { nconst = '' } = useParams();
  const state = useAsync(() => movieService.getPerson(nconst), [nconst]);

  return (
    <Async state={state}>
      {(p) => (
        <>
          <Row className="g-4 align-items-center">
            <Col xs="auto"><PersonPhoto id={p.id} name={p.name} size={140} /></Col>
            <Col>
              <h1 className="h2">{p.name}</h1>
              {p.lifeSpan && <p className="text-muted">{p.lifeSpan}</p>}
            </Col>
            <Col md={4}><BookmarkBox kind="names" id={p.id} /></Col>
          </Row>

          <PagedSection key={`co-${p.id}`} heading="Often plays with" emptyText="No co-players found."
            load={(page) => movieService.coPlayersOf(p.id, page)}
            render={(items) => (
              <PersonList rows={items.map((c) => ({ person: c.person, extra: `${c.sharedTitles} shared titles` }))} />
            )} />

          <PagedSection key={`words-${p.id}`} heading="Frequent words in the titles of this person" emptyText="No words found."
            load={(page) => movieService.wordsOf(p.id, page)}
            render={(items) => (
              <p>{items.map((w) => (
                <Badge key={w.word} bg="light" text="dark" className="border me-1 mb-1 fs-6 fw-normal">
                  {w.word} <span className="text-muted">{w.count}</span>
                </Badge>
              ))}</p>
            )} />
          <p className="mt-3"><Link to="/names">Back to persons</Link></p>
        </>
      )}
    </Async>
  );
}

// One title (route /titles/:tconst): details, your rating and bookmark, cast and similar titles.
import { Badge, Col, Row } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { movieService } from '../logic/movieService';
import { useAsync } from '../hooks/useAsync';
import { Async } from '../components/Async';
import { BookmarkBox } from '../components/BookmarkBox';
import { PagedSection } from '../components/PagedSection';
import { PersonList } from '../components/PersonList';
import { PosterImage } from '../components/PosterImage';
import { RatingBox } from '../components/RatingBox';
import { TitleList } from '../components/TitleList';

export function TitlePage() {
  const { tconst = '' } = useParams();
  const state = useAsync(() => movieService.getTitle(tconst), [tconst]);

  return (
    <Async state={state}>
      {(t) => (
        <>
          <Row className="g-4">
            <Col md={3}><PosterImage url={t.posterUrl} title={t.title} /></Col>
            <Col md={5}>
              <h1 className="h2">{t.title}{t.yearText && <small className="text-muted"> ({t.yearText})</small>}</h1>
              <p>
                {t.typeText && <Badge bg="dark" className="me-1">{t.typeText}</Badge>}
                {t.runtimeText && <Badge bg="secondary" className="me-1">{t.runtimeText}</Badge>}
                {t.genres.map((g) => <Badge key={g} bg="info" text="dark" className="me-1">{g}</Badge>)}
              </p>
              <p className="fs-5 mb-1">
                {t.rated ? <><strong>{t.ratingText}</strong> / 10</> : 'Not rated yet'}
                <small className="text-muted"> ({t.votesText})</small>
              </p>
              <p>{t.plot || <span className="text-muted">No plot available.</span>}</p>
            </Col>
            <Col md={4}>
              <RatingBox tconst={t.id} onChanged={state.reload} />
              <BookmarkBox kind="titles" id={t.id} />
            </Col>
          </Row>

          <PagedSection key={`cast-${t.id}`} heading="Cast and crew" emptyText="No cast listed."
            load={(page) => movieService.castOf(t.id, page)}
            render={(items) => <PersonList rows={items.map((c) => ({ person: c.person, extra: c.role }))} />} />

          <PagedSection key={`similar-${t.id}`} heading="Similar titles" emptyText="No similar titles found."
            load={(page) => movieService.similarTo(t.id, page)}
            render={(items) => <TitleList titles={items} />} />
          <p className="mt-3"><Link to="/titles">Back to all titles</Link></p>
        </>
      )}
    </Async>
  );
}

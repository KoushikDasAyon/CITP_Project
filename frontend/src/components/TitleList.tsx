import { Badge, ListGroup } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import type { TitleSummary } from '../logic/models';

export function TitleList({ titles }: { titles: TitleSummary[] }) {
  if (titles.length === 0) return <p className="text-muted">No titles found.</p>;
  return (
    <ListGroup>
      {titles.map((t) => (
        <ListGroup.Item key={t.id} action as={Link} to={`/titles/${t.id}`}
                        className="d-flex justify-content-between align-items-center">
          <span>{t.title}{t.yearText && <small className="text-muted"> ({t.yearText})</small>}</span>
          {t.ratingText && <Badge bg="secondary" pill>{t.ratingText}</Badge>}
        </ListGroup.Item>
      ))}
    </ListGroup>
  );
}

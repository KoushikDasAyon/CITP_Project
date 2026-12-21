import { ListGroup } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import type { PersonSummary } from '../logic/models';
import { PersonPhoto } from './PersonPhoto';

export interface PersonRow { person: PersonSummary; extra?: string }

export function PersonList({ rows }: { rows: PersonRow[] }) {
  if (rows.length === 0) return <p className="text-muted">No persons found.</p>;
  return (
    <ListGroup>
      {rows.map(({ person, extra }) => (
        <ListGroup.Item key={person.id} action as={Link} to={`/names/${person.id}`}
                        className="d-flex align-items-center gap-3">
          <PersonPhoto id={person.id} name={person.name} />
          <span>{person.name}{extra && <small className="d-block text-muted">{extra}</small>}</span>
        </ListGroup.Item>
      ))}
    </ListGroup>
  );
}

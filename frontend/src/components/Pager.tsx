// Previous / Next buttons. The backend does not tell the total number of pages (it would need a
// slow count), so we show the current page and whether a previous / next page exists.
import { Pagination } from 'react-bootstrap';

interface Props { page: number; hasPrev: boolean; hasNext: boolean; onChange: (page: number) => void }

export function Pager({ page, hasPrev, hasNext, onChange }: Props) {
  if (!hasPrev && !hasNext) return null;
  return (
    <Pagination className="justify-content-center my-3" aria-label="Pages">
      <Pagination.Prev disabled={!hasPrev} onClick={() => onChange(page - 1)}>Previous</Pagination.Prev>
      <Pagination.Item active>{page}</Pagination.Item>
      <Pagination.Next disabled={!hasNext} onClick={() => onChange(page + 1)}>Next</Pagination.Next>
    </Pagination>
  );
}

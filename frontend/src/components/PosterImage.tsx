// Movie poster, or a grey box if the title has none (or the picture cannot be loaded).
import { useState } from 'react';

export function PosterImage({ url, title }: { url: string | null; title: string }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) {
    return (
      <div className="bg-secondary-subtle text-secondary d-flex align-items-center justify-content-center rounded"
           style={{ aspectRatio: '2 / 3' }}>No poster</div>
    );
  }
  return (
    <img src={url} alt={`Poster of ${title}`} className="img-fluid rounded shadow-sm"
         referrerPolicy="no-referrer" onError={() => setFailed(true)} />
  );
}

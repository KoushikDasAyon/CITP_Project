// Round picture of a person from TMDB (task 3-D.2). While loading, or if there is no picture,
// a grey circle with the initials is shown.
import { useEffect, useState } from 'react';
import { movieService } from '../logic/movieService';

interface Props { id: string; name: string; size?: number }

export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

export function PersonPhoto({ id, name, size = 48 }: Props) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setUrl(null);
    movieService.personPhoto(id).then((u) => { if (!cancelled) setUrl(u); });
    return () => { cancelled = true; };
  }, [id]);

  const box = { width: size, height: size, flex: '0 0 auto' };
  if (url) {
    return <img src={url} alt={name} className="rounded-circle object-fit-cover" style={box} />;
  }
  return (
    <div className="rounded-circle bg-secondary-subtle text-secondary d-flex align-items-center justify-content-center fw-bold"
         style={{ ...box, fontSize: size / 3 }} aria-hidden="true">
      {initials(name)}
    </div>
  );
}

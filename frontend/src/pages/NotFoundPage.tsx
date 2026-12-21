import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="text-center py-5">
      <h1 className="h3">Page not found</h1>
      <p>The address does not exist.</p>
      <Link to="/">Go to the home page</Link>
    </div>
  );
}

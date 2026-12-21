// Shows a spinner while loading, an error message if it failed, or the data (visibility of system status).
import type { ReactNode } from 'react';
import { Alert, Spinner } from 'react-bootstrap';
import type { AsyncState } from '../hooks/useAsync';

export function ErrorAlert({ message }: { message: string }) {
  return <Alert variant="danger" role="alert">{message}</Alert>;
}

export function Loading() {
  return (
    <div className="text-center my-4">
      <Spinner animation="border" role="status"><span className="visually-hidden">Loading...</span></Spinner>
    </div>
  );
}

export function Async<T>({ state, children }: { state: AsyncState<T>; children: (data: T) => ReactNode }) {
  if (state.error) return <ErrorAlert message={state.status === 404 ? 'Not found.' : state.error} />;
  if (state.data === null) return <Loading />;
  return <>{children(state.data)}</>;
}

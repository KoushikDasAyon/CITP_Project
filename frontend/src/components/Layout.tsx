// The frame around every page: navigation bar on top, the page in the middle, a footer.
import { Container } from 'react-bootstrap';
import { Outlet } from 'react-router-dom';
import { NavBar } from './NavBar';

export function Layout() {
  return (
    <>
      <NavBar />
      <Container as="main" className="pb-5"><Outlet /></Container>
      <footer className="text-center text-muted small py-3 border-top">
        CIT/P portfolio project. Data: IMDb and OMDb. Pictures of persons: TMDB.
      </footer>
    </>
  );
}

// Navigation bar (task 3-E.2): the same on every page.
import { Container, Nav, Navbar, NavDropdown } from 'react-bootstrap';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <Navbar bg="dark" data-bs-theme="dark" expand="lg" className="mb-4">
      <Container>
        <Navbar.Brand as={Link} to="/">Movie App</Navbar.Brand>
        <Navbar.Toggle aria-controls="main-nav" />
        <Navbar.Collapse id="main-nav">
          <Nav className="me-auto">
            <Nav.Link as={NavLink} to="/" end>Home</Nav.Link>
            <Nav.Link as={NavLink} to="/titles">Titles</Nav.Link>
            <Nav.Link as={NavLink} to="/names">Persons</Nav.Link>
            <Nav.Link as={NavLink} to="/search">Search</Nav.Link>
          </Nav>
          <Nav>
            {user ? (
              <NavDropdown title={user.username} align="end" id="user-menu">
                <NavDropdown.Item as={Link} to="/bookmarks">My bookmarks</NavDropdown.Item>
                <NavDropdown.Item as={Link} to="/ratings">My ratings</NavDropdown.Item>
                <NavDropdown.Item as={Link} to="/history">Search history</NavDropdown.Item>
                <NavDropdown.Item as={Link} to="/account">Account</NavDropdown.Item>
                <NavDropdown.Divider />
                <NavDropdown.Item onClick={() => { logout(); navigate('/'); }}>Log out</NavDropdown.Item>
              </NavDropdown>
            ) : (
              <>
                <Nav.Link as={NavLink} to="/login">Log in</Nav.Link>
                <Nav.Link as={NavLink} to="/register">Register</Nav.Link>
              </>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

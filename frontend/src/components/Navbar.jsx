import { Link } from 'react-router';
import { useAuthContext } from '../hooks/useAuthContext';

const Navbar = () => {
  const { user, logout } = useAuthContext();

  return (
    <header>
      <div className="container">
        <Link className="brand" to="/">
          Project<span>Pilot</span>
        </Link>
        <nav>
          {user ? (
            <>
              <Link to="/">My Projects</Link>
              <Link to="/projects/new">+ New project</Link>
              <span>{user.email}</span>
              <button className="button ghost" type="button" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <Link to="/auth">Login</Link>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;

import { Link } from 'react-router';

const Navbar = () => {
  return (
    <header>
      <div className="container">
        <Link className="brand" to="/">
          Project<span>Pilot</span>
        </Link>
        <nav>
          <Link to="/">My Projects</Link>
          <Link to="/projects/new">+ New project</Link>
          <Link to="/auth">Login</Link>
        </nav>
      </div>
    </header>
  );
};

export default Navbar;

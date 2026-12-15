import { Link } from 'react-router';

const NotFound = () => {
  return (
    <section>
      <div className="page-head">
        <h1>404 — Page not found</h1>
      </div>
      <p className="muted">The page you’re looking for could not be found.</p>
      <Link className="button" to="/">
        Go to My Projects
      </Link>
    </section>
  );
};

export default NotFound;

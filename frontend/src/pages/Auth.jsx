import { useState } from 'react';
import { Navigate } from 'react-router';
import { useAuthContext } from '../hooks/useAuthContext';
import { registerUser } from '../services/api';

const Auth = () => {
  const [mode, setMode] = useState('login');
  const { user, login } = useAuthContext();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    try {
      setSubmitting(true);
      setError(null);
      setSuccess(null);
      if (mode === 'register') {
        // Create the account without storing the returned user or JWT.
        await registerUser(email, password);
        setMode('login');
        setSuccess('Welcome to ProjectPilot! Your account is ready. You can now log in.');
      } else {
        // The provider stores the user and token returned by the API.
        await login(email, password);
      }
      setPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Covers successful login and authenticated visits to /auth.
  if (user) return <Navigate to="/" replace />;

  return (
    <section className="auth">
      <h1>{mode === 'login' ? 'Login' : 'Register'}</h1>
      <p className="muted">
        {mode === 'login' ? 'Log in with your existing account.' : 'Create your ProjectPilot account.'}
      </p>

      <form onSubmit={handleSubmit}>
        {success && <p className="success" role="status">{success}</p>}
        {error && <div className="error" role="alert">{error}</div>}
        <label htmlFor="email">
          Email
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>

        <label htmlFor="password">
          Password
          <input
            id="password"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>

        <div className="form-actions">
          <button className="button" type="submit" disabled={submitting}>
            {submitting
              ? mode === 'login' ? 'Logging in…' : 'Registering…'
              : mode === 'login' ? 'Login' : 'Register'}
          </button>
          <button
            className="button ghost"
            type="button"
            disabled={submitting}
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError(null);
              setSuccess(null);
            }}
          >
            {mode === 'login' ? 'Need an account?' : 'Already registered?'}
          </button>
        </div>
      </form>
    </section>
  );
};

export default Auth;

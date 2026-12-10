import { useState } from 'react';

const Auth = () => {
  const [mode, setMode] = useState('login');

  return (
    <section className="auth">
      <h1>{mode === 'login' ? 'Login' : 'Register'}</h1>
      <p className="muted">
        Authentication is part of the Impact Week requirements. The form is in place; wiring it to
        the API comes next.
      </p>

      <form onSubmit={(event) => event.preventDefault()}>
        <label htmlFor="email">
          Email
          <input id="email" type="email" autoComplete="email" />
        </label>

        <label htmlFor="password">
          Password
          <input
            id="password"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
        </label>

        <div className="form-actions">
          <button className="button" type="submit">
            {mode === 'login' ? 'Login' : 'Register'}
          </button>
          <button
            className="button ghost"
            type="button"
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
          >
            {mode === 'login' ? 'Need an account?' : 'Already registered?'}
          </button>
        </div>
      </form>
    </section>
  );
};

export default Auth;

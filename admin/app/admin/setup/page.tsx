'use client';

import { FormEvent, useState } from 'react';
import { api } from '../../../lib/api';

export default function AdminSetupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authenticatorCode, setAuthenticatorCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${api}/auth/bootstrap-admin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, authenticatorCode }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not set up the administrator.');
      setPassword('');
      setAuthenticatorCode('');
      setCreated(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not connect to Helpi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="loginPage">
      <section className="loginCard" aria-labelledby="admin-setup-title">
        <p className="eyebrow">OWNER SETUP · ONE ADMIN ONLY</p>
        <h1 id="admin-setup-title">Set up the first admin</h1>
        <p>This creates a new administrator account once. It cannot change a member account into an admin. Setup closes automatically after an admin exists, and this authenticator will be required at sign-in.</p>
        {created ? (
          <div className="inlineStatus ok" role="status">
            Administrator account created. Sign in to the portal now.
            <a className="portalLink" href="/admin">Go to admin sign-in</a>
          </div>
        ) : (
          <form className="adminSetupForm" onSubmit={submit}>
            <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={80} required autoComplete="name" /></label>
            <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></label>
            <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={12} maxLength={128} required autoComplete="new-password" /></label>
            <label>Authenticator code<input inputMode="numeric" value={authenticatorCode} onChange={(event) => setAuthenticatorCode(event.target.value.replace(/\D/g, '').slice(0, 6))} pattern="[0-9]{6}" minLength={6} maxLength={6} required autoComplete="one-time-code" /></label>
            {error && <div className="alert" role="alert">{error}</div>}
            <button className="primary" disabled={busy} aria-busy={busy}>{busy ? 'Setting up…' : 'Create the first admin'}</button>
          </form>
        )}
        <p className="muted">Enter the current six-digit code from the system owner’s authenticator app.</p>
      </section>
    </main>
  );
}

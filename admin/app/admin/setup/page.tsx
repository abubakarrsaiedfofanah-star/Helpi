'use client';

import { FormEvent, useState } from 'react';
import { api } from '../../../lib/api';

export default function AdminSetupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('KE');
  const [password, setPassword] = useState('');
  const [setupSecret, setSetupSecret] = useState('');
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
        body: JSON.stringify({ name, email, countryCode, password, setupSecret }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not set up the administrator.');
      setPassword('');
      setSetupSecret('');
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
        <p>This creates a new administrator account once. It cannot change a member account into an admin. Setup closes automatically after an admin exists.</p>
        {created ? (
          <div className="inlineStatus ok" role="status">
            Administrator account created. Sign in to the portal now.
            <a className="portalLink" href="/admin">Go to admin sign-in</a>
          </div>
        ) : (
          <form className="adminSetupForm" onSubmit={submit}>
            <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={80} required autoComplete="name" /></label>
            <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></label>
            <label>Country code<input value={countryCode} onChange={(event) => setCountryCode(event.target.value.replace(/[^a-z]/gi, '').slice(0, 2).toUpperCase())} pattern="[A-Z]{2}" minLength={2} maxLength={2} required autoComplete="country" /></label>
            <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={12} maxLength={128} required autoComplete="new-password" /></label>
            <label>One-time setup secret<input type="password" value={setupSecret} onChange={(event) => setSetupSecret(event.target.value)} minLength={32} maxLength={256} required autoComplete="off" /></label>
            {error && <div className="alert" role="alert">{error}</div>}
            <button className="primary" disabled={busy} aria-busy={busy}>{busy ? 'Setting up…' : 'Create the first admin'}</button>
          </form>
        )}
        <p className="muted">Keep the setup secret private. After setup, remove it from the API environment settings.</p>
      </section>
    </main>
  );
}

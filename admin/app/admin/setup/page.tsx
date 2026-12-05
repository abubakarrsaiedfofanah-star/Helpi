'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api } from '../../../lib/api';

async function readApiResult(response: Response) {
  const body = await response.text();
  let result: Record<string, unknown>;
  try {
    result = JSON.parse(body) as Record<string, unknown>;
  } catch {
    throw new Error('The setup API returned a web page instead of JSON. Check NEXT_PUBLIC_API_URL and redeploy the latest API.');
  }
  if (!response.ok) {
    throw new Error(typeof result.message === 'string' ? result.message : 'Could not check admin setup status.');
  }
  return result;
}

export default function AdminSetupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authenticatorCode, setAuthenticatorCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [availabilityError, setAvailabilityError] = useState('');

  const checkAvailability = useCallback(async () => {
    setAvailable(null);
    setAvailabilityError('');
    try {
      const response = await fetch(`${api}/auth/bootstrap-admin/availability`, { cache: 'no-store' });
      const result = await readApiResult(response);
      setAvailable(result.available === true);
    } catch (cause) {
      setAvailabilityError(cause instanceof Error ? cause.message : 'Could not connect to Helpi.');
    }
  }, []);

  useEffect(() => { void checkAvailability(); }, [checkAvailability]);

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
      await readApiResult(response);
      setPassword('');
      setAuthenticatorCode('');
      setCreated(true);
      setAvailable(false);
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
        <p>This creates the one system administrator account. It cannot promote a member account. The owner's authenticator is separate from member MFA and is required at every admin sign-in.</p>
        {available === null ? (
          <div className="inlineStatus" role="status">
            {availabilityError || 'Checking whether first-admin setup is available…'}
            {availabilityError && <button className="portalLink" type="button" onClick={() => void checkAvailability()}>Check again</button>}
          </div>
        ) : available === false || created ? (
          <div className="inlineStatus ok" role="status">
            {created ? 'Administrator account created. Setup is now closed.' : 'First-admin setup is closed because an administrator already exists.'}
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
        <p className="muted">Enter the current six-digit code from the system owner's private authenticator. To scan the seed safely, create its QR on your computer with <code>node scripts/create-admin-authenticator-qr.mjs</code> from the backend folder. Keep the seed and QR private.</p>
      </section>
    </main>
  );
}

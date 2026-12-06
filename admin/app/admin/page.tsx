'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { AuditTrailView } from '../../components/AuditTrailView';
import { DashboardOverview } from '../../components/DashboardOverview';
import { Header } from '../../components/Header';
import { HelpiLogo } from '../../components/HelpiLogo';
import { OrganizationsView } from '../../components/OrganizationsView';
import { PeopleView } from '../../components/PeopleView';
import { MessagesAdminView } from '../../components/MessagesAdminView';
import { PasswordInput } from '../../components/PasswordInput';
import { RequestsView } from '../../components/RequestsView';
import { SafetyReportsView } from '../../components/SafetyReportsView';
import { Sidebar } from '../../components/Sidebar';
import { adminFetch, api, clearAdminSession, saveAdminSession } from '../../lib/api';

type Tab = 'overview' | 'requests' | 'people' | 'messages' | 'organizations' | 'safety' | 'audit';
type Dashboard = {
  users: number;
  activeUsers: number;
  pendingUsers: number;
  suspendedUsers: number;
  publishedRequests: number;
  openReports: number;
  safeguarding: number;
  organizations: number;
  requestGroups: { category: string; _count: { _all: number } }[];
};

const tabs: { id: Tab; label: string; icon: string }[] = [
  { id: 'overview', label: 'Dashboard', icon: 'H' },
  { id: 'requests', label: 'Requests', icon: 'R' },
  { id: 'people', label: 'People', icon: 'P' },
  { id: 'messages', label: 'Messages', icon: 'M' },
  { id: 'organizations', label: 'Organizations', icon: 'O' },
  { id: 'safety', label: 'Safety reports', icon: '!' },
  { id: 'audit', label: 'Audit trail', icon: 'A' },
];

const featureCards: [string, string, Tab][] = [
  ['Support requests', 'Browse requests by support group and amount.', 'requests'],
  ['People', 'Manage member accounts and access.', 'people'],
  ['Community messages', 'Contact members and review chats for a documented safety concern.', 'messages'],
  ['Organizations', 'See NGOs and community partners.', 'organizations'],
  ['Community safety', 'Review community conduct reports.', 'safety'],
];

const titles: Record<Tab, string> = {
  overview: 'Connect people with support.',
  requests: 'Requests by support group.',
  people: 'Community accounts and access.',
  messages: 'Keep community conversations safe.',
  organizations: 'Organizations and community helpers.',
  safety: 'Support a safe community.',
  audit: 'Review administrator activity.',
};

export default function Page() {
  const [token, setToken] = useState('');
  const [d, setD] = useState<Dashboard | null>(null);
  const [tab, setTab] = useState<Tab>('overview');
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const load = useCallback(async (authToken: string, quiet = false) => {
    if (!quiet) setDashboardLoading(true);
    try {
      const response = await adminFetch('/admin/dashboard', {}, authToken);
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          clearAdminSession();
          setToken('');
        }
        throw new Error(response.status === 403 ? 'Administrator access is required.' : 'Could not load the admin dashboard.');
      }
      setD(await response.json());
      setLastUpdated(new Date());
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not connect to Helpi.');
    } finally {
      if (!quiet) setDashboardLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem('helpi_admin_token') || '';
    if (saved) {
      setToken(saved);
      void load(saved);
    }
  }, [load]);

  useEffect(() => {
    const expire = () => {
      setToken('');
      setD(null);
      setError('Your admin session expired. Sign in again.');
    };
    window.addEventListener('helpi-admin-session-expired', expire);
    return () => window.removeEventListener('helpi-admin-session-expired', expire);
  }, []);

  useEffect(() => {
    if (!token) return;
    const refresh = () => { if (document.visibilityState === 'visible') void load(token, true); };
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener('focus', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, [token, load]);

  const signIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${api}/auth/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, ...(mfaCode ? { mfaCode } : {}) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Sign-in failed.');
      if (result.user?.role !== 'ADMIN') throw new Error('This account is not an administrator.');
      saveAdminSession(result.accessToken, result.refreshToken);
      setToken(result.accessToken);
      await load(result.accessToken);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const signOut = () => {
    const refreshToken = sessionStorage.getItem('helpi_admin_refresh_token');
    if (refreshToken) {
      void fetch(`${api}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
    }
    clearAdminSession();
    setToken('');
    setD(null);
    setError('');
  };

  if (!token) {
    return (
      <main className="loginPage">
        <form className="loginCard" onSubmit={signIn}>
          <HelpiLogo className="brandLogo loginLogo" />
          <p className="eyebrow">HELPI ADMIN</p>
          <h1>Welcome back</h1>
          <p>Sign in to manage community accounts, requests, organizations, and safety reports.</p>
          <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="username" /></label>
          <label>Password<PasswordInput value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" /></label>
          <label>Admin authenticator code <span className="muted">Owner's private 2FA</span><input inputMode="numeric" value={mfaCode} onChange={(event) => setMfaCode(event.target.value.replace(/\D/g, '').slice(0, 6))} pattern="[0-9]{6}" minLength={6} maxLength={6} autoComplete="one-time-code" /></label>
          {error && <div className="alert" role="alert">{error}</div>}
          <button className="primary" disabled={busy} aria-busy={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </main>
    );
  }

  const cards: [string, number | undefined, string][] = [
    ['Active people', d?.activeUsers, 'accounts'],
    ['Requests', d?.publishedRequests, 'published'],
    ['Pending accounts', d?.pendingUsers, 'awaiting account activation'],
    ['Open reports', d?.openReports, 'awaiting review'],
    ['Safeguarding cases', d?.safeguarding, 'open or being investigated'],
    ['Organizations', d?.organizations, 'community partners'],
  ];

  return (
    <main>
      <Sidebar open={open} tab={tab} setTab={setTab} setOpen={setOpen} tabs={tabs} onSignOut={signOut} />
      <section className="content">
        <Header setOpen={setOpen} search={search} setSearch={setSearch} setTab={setTab} />
        <div className="adminSync" role="status" aria-live="polite">
          <span className={error ? 'syncDot offline' : 'syncDot'} />
          {error ? 'Connection issue' : `Connected${lastUpdated ? ` · Updated ${lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}`}
          <button onClick={() => void load(token)} disabled={dashboardLoading} aria-label="Refresh admin data">Refresh</button>
        </div>
        <label className="mobileSearch"><span>Search workspace</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Requests, people, organizations…" /></label>
        <nav className="mobileTabs" aria-label="Admin sections">
          {tabs.map((item) => <button className={tab === item.id ? 'active' : ''} onClick={() => setTab(item.id)} key={item.id}>{item.label}</button>)}
        </nav>
        {tab === 'overview' ? <DashboardOverview d={d} title={titles[tab]} error={error} loading={dashboardLoading} load={() => void load(token)} setTab={setTab} cards={cards} featureCards={featureCards} />
          : tab === 'requests' ? <RequestsView token={token} search={search} />
            : tab === 'people' ? <PeopleView token={token} search={search} />
                : tab === 'messages' ? <MessagesAdminView token={token} search={search} />
                  : tab === 'organizations' ? <OrganizationsView token={token} search={search} />
                : tab === 'safety' ? <SafetyReportsView token={token} search={search} />
                  : <AuditTrailView token={token} search={search} />}
      </section>
    </main>
  );
}

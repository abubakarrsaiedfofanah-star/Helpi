'use client';

import { useEffect, useMemo, useState } from 'react';
import { adminFetch } from '../lib/api';

type Member = { id: string; name: string; email: string; role: string; supportGroup: string | null; countryCode: string };
type Thread = {
  id: string;
  status: string;
  case: { id: string; title: string; category: string } | null;
  participants: Member[];
  lastMessageAt: string | null;
  messageCount: number;
};
type ReviewedMessage = {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
  sender: { id: string; name: string; role: string };
  attachmentName: string | null;
  attachmentMimeType: string | null;
  attachmentUrl: string | null;
};

const groupLabel = (member: Member) => member.supportGroup?.replaceAll('_', ' ').toLowerCase() || 'Helper';

export function MessagesAdminView({ token, search }: { token: string; search: string }) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [threadLoading, setThreadLoading] = useState(true);
  const [memberSearch, setMemberSearch] = useState('');
  const [members, setMembers] = useState<Member[]>([]);
  const [memberLoading, setMemberLoading] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [selectedThread, setSelectedThread] = useState<Thread | null>(null);
  const [reviewReason, setReviewReason] = useState('');
  const [reviewedMessages, setReviewedMessages] = useState<ReviewedMessage[] | null>(null);
  const [composeReason, setComposeReason] = useState('');
  const [body, setBody] = useState('');
  const [kind, setKind] = useState<'MESSAGE' | 'WARNING'>('MESSAGE');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadThreads = async () => {
    setThreadLoading(true);
    setError('');
    try {
      const query = new URLSearchParams();
      if (search.trim()) query.set('q', search.trim());
      const response = await adminFetch(`/admin/messages/threads?${query}`, {}, token);
      if (!response.ok) throw new Error('Could not load conversation list.');
      setThreads(await response.json());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not connect to Helpi.');
    } finally {
      setThreadLoading(false);
    }
  };

  useEffect(() => { void loadThreads(); }, [token, search]);

  const visibleThreads = useMemo(() => threads.filter((thread) =>
    !search.trim() || [
      thread.case?.title ?? '',
      ...thread.participants.flatMap((participant) => [participant.name, participant.email]),
    ].some((value) => value.toLowerCase().includes(search.trim().toLowerCase()))), [threads, search]);

  const findMembers = async () => {
    if (memberSearch.trim().length < 2) {
      setError('Enter at least two letters to find a member.');
      return;
    }
    setMemberLoading(true);
    setError('');
    try {
      const query = new URLSearchParams({ q: memberSearch.trim() });
      const response = await adminFetch(`/admin/messages/members?${query}`, {}, token);
      if (!response.ok) throw new Error('Could not search active members.');
      setMembers(await response.json());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not search members.');
    } finally {
      setMemberLoading(false);
    }
  };

  const review = async () => {
    if (!selectedThread) return;
    if (reviewReason.trim().length < 12) {
      setError('Add a specific safety reason (at least 12 characters) before opening messages.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = await adminFetch(`/admin/messages/threads/${selectedThread.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reviewReason.trim() }),
      }, token);
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not review this conversation.');
      setReviewedMessages(result.messages);
      setNotice('Conversation opened. This access was recorded in the audit trail.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not review this conversation.');
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    if (!selectedMember) return;
    if (composeReason.trim().length < 12) {
      setError('Enter a specific support or safety reason (at least 12 characters).');
      return;
    }
    if (!body.trim()) {
      setError('Write a message before sending.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await adminFetch(`/admin/messages/members/${selectedMember.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: body.trim(), kind, reason: composeReason.trim() }),
      }, token);
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not send the message.');
      setNotice(`${kind === 'WARNING' ? 'Safety notice' : 'Message'} sent to ${selectedMember.name}. The action was recorded.`);
      setBody('');
      setSelectedMember(null);
      setMembers([]);
      setMemberSearch('');
      await loadThreads();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not send the message.');
    } finally {
      setBusy(false);
    }
  };

  const openReview = (thread: Thread) => {
    setSelectedThread(thread);
    setReviewedMessages(null);
    setReviewReason('');
    setNotice('');
    setError('');
  };

  return <>
    <section className="sectionHead requestHeading">
      <div><p className="eyebrow">COMMUNITY SAFETY</p><h1>Messages</h1><p>Contact active members and review conversations only when there is a specific safety or support reason.</p></div>
      <button className="ghost" onClick={() => void loadThreads()} disabled={threadLoading}>Refresh</button>
    </section>

    <aside className="messagePrivacyNotice">
      <strong>Respect private conversations</strong>
      <p>Conversation text is hidden until you enter a specific reason. Every review, message, and safety notice is recorded in the audit trail. Use review for a member report, safeguarding concern, or other documented safety issue.</p>
    </aside>

    {error && <div className="alert" role="alert">{error}</div>}
    {notice && <div className="inlineStatus ok" role="status">{notice}</div>}

    <section className="adminMessagesLayout">
      <div className="adminMessagePanel">
        <div className="adminMessagePanelHead"><div><h2>Recent conversations</h2><p>List shows participants and dates only; message text stays hidden.</p></div></div>
        {threadLoading && <div className="inlineStatus">Loading conversations…</div>}
        {!threadLoading && visibleThreads.length === 0 && <div className="emptyState"><h3>No conversations found</h3><p>Conversations with messages will appear here.</p></div>}
        <div className="adminConversationList">{visibleThreads.map((thread) => <article className="adminConversation" key={thread.id}>
          <div><strong>{thread.participants.map((participant) => participant.name).join(' · ') || 'Community members'}</strong>
            <small>{thread.case ? `${thread.case.category.replaceAll('_', ' ')} request · ` : 'Direct chat · '}{thread.messageCount} messages · {thread.lastMessageAt ? new Date(thread.lastMessageAt).toLocaleString() : 'No recent message'}</small>
          </div>
          <button className="ghost smallAction" onClick={() => openReview(thread)}>Review with reason</button>
        </article>)}</div>
      </div>

      <div className="adminMessagePanel">
        <div className="adminMessagePanelHead"><div><h2>Contact a member</h2><p>Search by name, email, or country. Admin accounts are excluded.</p></div></div>
        <div className="adminMemberSearch"><input value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void findMembers(); } }} placeholder="Search active members" aria-label="Search active members" /><button className="ghost" onClick={() => void findMembers()} disabled={memberLoading}>{memberLoading ? 'Searching…' : 'Search'}</button></div>
        {members.length > 0 && <div className="adminMemberResults">{members.map((member) => <button className={selectedMember?.id === member.id ? 'adminMemberResult selected' : 'adminMemberResult'} key={member.id} onClick={() => { setSelectedMember(member); setError(''); }}>
          <span><strong>{member.name}</strong><small>{member.email} · {groupLabel(member)} · {member.countryCode}</small></span><span>{selectedMember?.id === member.id ? 'Selected' : 'Select'}</span>
        </button>)}</div>}
        {members.length === 0 && memberSearch && !memberLoading && <p className="muted">Search for a member to start a private Helpi Support chat.</p>}
        {selectedMember && <div className="adminCompose">
          <label>Message type<select value={kind} onChange={(event) => setKind(event.target.value as 'MESSAGE' | 'WARNING')}><option value="MESSAGE">Support message</option><option value="WARNING">Safety warning</option></select></label>
          <label>Reason for contacting {selectedMember.name}<textarea value={composeReason} onChange={(event) => setComposeReason(event.target.value)} maxLength={300} placeholder="For example: following up on the safety report submitted on 6 December." /></label>
          <label>{kind === 'WARNING' ? 'Warning message' : 'Message'}<textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={4000} placeholder={kind === 'WARNING' ? 'Explain the community rule and what action is needed.' : 'Write a helpful message.'} /></label>
          <button className="primary" disabled={busy || !body.trim() || composeReason.trim().length < 12} onClick={() => void send()}>{busy ? 'Sending…' : kind === 'WARNING' ? 'Send safety warning' : 'Send message'}</button>
          <small>The member receives a Helpi message notification. Your reason and action are recorded.</small>
        </div>}
      </div>
    </section>

    {selectedThread && <div className="reviewScrim" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedThread(null); }}>
      <section className="reviewDialog" role="dialog" aria-modal="true" aria-labelledby="review-title">
        <div className="reviewDialogHead"><div><p className="eyebrow">AUDITED SAFETY ACCESS</p><h2 id="review-title">Review conversation</h2></div><button className="ghost smallAction" onClick={() => setSelectedThread(null)}>Close</button></div>
        {!reviewedMessages ? <>
          <p>Participants: {selectedThread.participants.map((participant) => participant.name).join(' · ') || 'Community members'}</p>
          <label>Why is this review needed?<textarea value={reviewReason} onChange={(event) => setReviewReason(event.target.value)} maxLength={300} placeholder="Reference the report, safety concern, or member request. Access is logged." /></label>
          <button className="primary" disabled={busy || reviewReason.trim().length < 12} onClick={() => void review()}>{busy ? 'Recording access…' : 'Record reason and open chat'}</button>
        </> : <div className="reviewMessageList">{reviewedMessages.map((message) => <article className="reviewMessage" key={message.id}>
          <div><strong>{message.sender.name}</strong><time>{new Date(message.createdAt).toLocaleString()}</time></div>
          <p>{message.body || (message.attachmentName ? `Sent ${message.attachmentName}` : '')}</p>
          {message.attachmentUrl && <a href={message.attachmentUrl} target="_blank" rel="noreferrer">Open attachment: {message.attachmentName || 'file'}</a>}
        </article>)}</div>}
      </section>
    </div>}
  </>;
}

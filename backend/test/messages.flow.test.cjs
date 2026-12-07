const assert = require('node:assert/strict');
const test = require('node:test');
const { MessagesController } = require('../dist/messages/messages');

test('two members can start a conversation, exchange messages, and only participants can read it', async () => {
  const people = [
    { id: 'requester-1', name: 'Requester', publicAlias: null, publicIdentityMode: 'REAL', role: 'MEMBER' },
    { id: 'helper-1', name: 'Helper', publicAlias: null, publicIdentityMode: 'REAL', role: 'MEMBER' },
    { id: 'outsider-1', name: 'Outsider', publicAlias: null, publicIdentityMode: 'REAL', role: 'MEMBER' },
  ];
  const request = {
    id: 'case-1', ownerId: 'requester-1', title: 'Test support request', currency: 'KES', status: 'PUBLISHED',
    publicIdentityMode: 'REAL', publicDisplayName: null,
    owner: { name: 'Requester', publicAlias: null, publicIdentityMode: 'REAL' },
  };
  const threads = [];
  const messages = [];
  const broadcasts = [];
  const matchesParticipant = (thread, id) => thread.participants.some((person) => person.id === id);
  const prisma = {
    helpCase: { findUnique: async () => request },
    messageThread: {
      findMany: async ({ where }) => threads.filter((thread) =>
        (!where.caseId || thread.caseId === where.caseId) && matchesParticipant(thread, where.participants.some.id)),
      create: async ({ data }) => {
        const thread = {
          id: 'thread-1', caseId: data.caseId,
          participants: data.participants.connect.map(({ id }) => people.find((person) => person.id === id)),
          updatedAt: new Date(),
        };
        threads.push(thread);
        return thread;
      },
      findFirst: async ({ where }) => threads.find((thread) =>
        thread.id === where.id && matchesParticipant(thread, where.participants.some.id)) ?? null,
      update: async ({ where, data }) => {
        const thread = threads.find((item) => item.id === where.id);
        Object.assign(thread, data);
        return thread;
      },
    },
    message: {
      count: async ({ where }) => messages.filter((message) => message.threadId === where.threadId).length,
      create: async ({ data }) => {
        const message = { id: `message-${messages.length + 1}`, ...data, createdAt: new Date() };
        messages.push(message);
        return message;
      },
      findMany: async ({ where }) => messages.filter((message) => message.threadId === where.threadId).reverse(),
    },
  };
  const gateway = { broadcastMessage: (threadId, message) => broadcasts.push({ threadId, message }) };
  const controller = new MessagesController(prisma, {}, gateway);
  const as = (sub) => ({ user: { sub } });

  const started = await controller.startCaseChat(as('helper-1'), { caseId: 'case-1' });
  assert.equal(started.id, 'thread-1');

  const requesterThreads = await controller.threads(as('requester-1'));
  assert.equal(requesterThreads.length, 1);
  assert.equal(requesterThreads[0].participants.length, 2);

  const initialForRequester = await controller.messages(as('requester-1'), started.id);
  assert.match(initialForRequester[0].body, /would like to talk about how I can help/);

  await controller.send(as('requester-1'), started.id, { body: 'Thanks, let us discuss this.' });
  const receivedByHelper = await controller.messages(as('helper-1'), started.id);
  assert.equal(receivedByHelper.length, 2);
  assert.equal(receivedByHelper[1].body, 'Thanks, let us discuss this.');
  assert.equal(broadcasts.length, 2);

  await assert.rejects(
    controller.messages(as('outsider-1'), started.id),
    (error) => error.getStatus?.() === 403,
  );
});

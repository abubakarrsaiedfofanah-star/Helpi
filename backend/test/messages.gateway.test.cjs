const assert = require('node:assert/strict');
const test = require('node:test');
const { MessagesGateway } = require('../dist/messages/messages.gateway');

test('socket events fail closed until member authentication succeeds', async () => {
  let databaseQueries = 0;
  const gateway = new MessagesGateway({}, {
    messageThread: {
      findFirst: async () => {
        databaseQueries += 1;
        return { id: 'thread-1' };
      },
    },
    message: { create: async () => { throw new Error('must not create messages'); } },
  });
  const socket = { data: {}, join: async () => {} };

  assert.deepEqual(await gateway.join(socket, { threadId: 'thread-1' }), {
    ok: false,
    error: 'Authentication required.',
  });
  assert.deepEqual(await gateway.send(socket, {
    threadId: 'thread-1',
    body: 'unauthenticated message',
  }), { ok: false, error: 'Authentication required.' });
  assert.deepEqual(await gateway.invite(socket, {
    threadId: 'thread-1',
    type: 'audio',
  }), { ok: false, error: 'Call unavailable.' });
  assert.equal(databaseQueries, 0);
});

test('authorized socket messages are trimmed, persisted, and update inbox ordering', async () => {
  const events = [];
  const updates = [];
  const created = [];
  const gateway = new MessagesGateway({}, {
    messageThread: {
      findFirst: async ({ where }) => where.participants.some.id === 'member-1'
        ? { id: 'thread-1' }
        : null,
      update: async (input) => updates.push(input),
    },
    message: {
      create: async ({ data }) => {
        created.push(data);
        return { id: 'message-1', ...data };
      },
    },
  });
  gateway.server = { to: (room) => ({ emit: (event, data) => events.push({ room, event, data }) }) };
  const socket = {
    data: { userId: 'member-1' },
    join: async () => {},
  };

  const result = await gateway.send(socket, {
    threadId: 'thread-1',
    body: '  Hello from socket  ',
  });

  assert.equal(result.ok, true);
  assert.equal(result.message.body, 'Hello from socket');
  assert.deepEqual(created[0], {
    threadId: 'thread-1',
    senderId: 'member-1',
    body: 'Hello from socket',
  });
  assert.equal(updates[0].where.id, 'thread-1');
  assert.equal(events[0].event, 'message:new');
});

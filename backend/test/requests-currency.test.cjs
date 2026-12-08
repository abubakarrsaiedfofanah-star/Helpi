const assert = require('node:assert/strict');
const test = require('node:test');
const { CasesService } = require('../dist/cases/cases.service');
const { CurrencyController } = require('../dist/currency/currency.controller');

test('help requests retain their title, description, country, and selected currency', async () => {
  let saved;
  const service = new CasesService(
    { helpCase: { create: async (input) => { saved = input.data; return input.data; } } },
    { get: async () => ({ enabled: true, currencies: ['GHS', 'USD'] }) },
  );

  await service.create('member-1', {
    title: 'School transport support',
    description: 'I need help covering transport to attend classes this term.',
    category: 'OTHER',
    goalMinor: 12500,
    currency: 'usd',
    countryCode: 'gh',
  });

  assert.equal(saved.title, 'School transport support');
  assert.equal(saved.description, 'I need help covering transport to attend classes this term.');
  assert.equal(saved.goalMinor, 12500);
  assert.equal(saved.currency, 'USD');
  assert.equal(saved.countryCode, 'GH');
});

test('help requests reject a currency not enabled for their selected country', async () => {
  const service = new CasesService(
    { helpCase: { create: async () => assert.fail('must not create the request') } },
    { get: async () => ({ enabled: true, currencies: ['GHS'] }) },
  );
  await assert.rejects(
    service.create('member-1', {
      title: 'School transport support',
      description: 'I need help covering transport to attend classes this term.',
      category: 'OTHER',
      goalMinor: 12500,
      currency: 'USD',
      countryCode: 'GH',
    }),
    (error) => error.getStatus?.() === 403,
  );
});

test('currency conversion supplies daily KES rates when no custom provider is configured', async (t) => {
  const previousProvider = process.env.FX_PROVIDER_URL;
  delete process.env.FX_PROVIDER_URL;
  const originalFetch = global.fetch;
  t.after(() => {
    global.fetch = originalFetch;
    if (previousProvider === undefined) delete process.env.FX_PROVIDER_URL;
    else process.env.FX_PROVIDER_URL = previousProvider;
  });
  global.fetch = async () => new Response(
    JSON.stringify({ date: '2026-12-08', kes: { usd: 0.0075 } }),
    { status: 200, headers: { 'content-type': 'application/json' } },
  );

  const result = await new CurrencyController().convert('1000', 'kes', 'usd');
  assert.equal(result.rate, 0.0075);
  assert.equal(result.converted, 7.5);
  assert.equal(result.from, 'KES');
  assert.equal(result.to, 'USD');
  assert.equal(result.rateDate, '2026-12-08');
});

test('same-currency conversion works without an external rate provider', async () => {
  const result = await new CurrencyController().convert('125.5', 'KES', 'KES');
  assert.equal(result.converted, 125.5);
  assert.equal(result.rate, 1);
});

const assert = require('node:assert/strict');
const test = require('node:test');
const { CasesService } = require('../dist/cases/cases.service');
const { CurrencyController } = require('../dist/currency/currency.controller');

test('help requests store the amount, category, country, and currency without a personal explanation', async () => {
  let saved;
  const service = new CasesService(
    { helpCase: { create: async (input) => { saved = input.data; return input.data; } } },
    { get: async () => ({ enabled: true, currencies: ['GHS', 'USD'] }) },
  );

  await service.create('member-1', {
    category: 'OTHER',
    goalMinor: 12500,
    currency: 'usd',
    countryCode: 'gh',
  });

  assert.equal(saved.title, 'Financial support request');
  assert.equal(saved.description, 'Contact directly to discuss support.');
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
      category: 'OTHER',
      goalMinor: 12500,
      currency: 'USD',
      countryCode: 'GH',
    }),
    (error) => error.getStatus?.() === 403,
  );
});

test('public request listings do not return a purpose or narrative field', async () => {
  let query;
  const service = new CasesService(
    { helpCase: { findMany: async (input) => { query = input; return []; } } },
    {},
  );

  await service.list();

  assert.equal(query.select.title, undefined);
  assert.equal(query.select.description, undefined);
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

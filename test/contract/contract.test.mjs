// What every backend of the kit must do, whatever the framework. Runs against
// an API that is already up and whose database may be changed:
//
//   API_URL=http://localhost:3001 node --test test/contract/contract.test.mjs
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';

const base = process.env.API_URL ?? 'http://localhost:3001';
const run = randomUUID().slice(0, 8); // keeps the data of each run apart

async function call(method, path, body) {
  const response = await fetch(base + path, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: typeof body === 'string' || body === undefined ? body : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, type: response.headers.get('content-type') ?? '', body: text && JSON.parse(text) };
}

const create = (name, price = '10.50') => call('POST', '/api/products', { name: `${name} ${run}`, price });
const list = (query) => call('GET', `/api/products?${new URLSearchParams(query)}`);

function assertProblem(response, status) {
  assert.equal(response.status, status);
  assert.match(response.type, /^application\/problem\+json/);
  assert.equal(response.body.status, status);
  assert.equal(typeof response.body.title, 'string');
  assert.ok(response.body.detail);
}

function assertInvalid(response, ...fields) {
  assertProblem(response, 422);
  assert.deepEqual(response.body.errors.map((e) => e.field).sort(), fields.sort());
  assert.ok(response.body.errors.every((e) => e.message));
}

test('health is public and outside /api', async () => {
  assert.equal((await call('GET', '/health')).status, 200);
});

test('unknown routes answer 404 as a problem', async () => {
  assertProblem(await call('GET', '/api/does-not-exist'), 404);
});

test('broken JSON answers 400 as a problem', async () => {
  assertProblem(await call('POST', '/api/products', '{oops'), 400);
});

test('creates and returns the product', async () => {
  const created = await create('  Coffee');
  assert.equal(created.status, 201);
  assert.equal(created.body.name, `Coffee ${run}`);
  assert.equal(created.body.price, '10.50');
  assert.match(created.body.id, /^[0-9a-f]{8}-[0-9a-f]{4}-7/);
  assert.ok(!Number.isNaN(Date.parse(created.body.createdAt)));
  assert.match(created.body.createdAt, /(Z|[+-]\d\d:\d\d)$/);

  const found = await call('GET', `/api/products/${created.body.id}`);
  assert.equal(found.status, 200);
  assert.deepEqual(found.body, created.body);
});

test('keeps every cent of large values', async () => {
  assert.equal((await create('Large', '999999999999.99')).body.price, '999999999999.99');
  assert.equal((await create('Whole', '3')).body.price, '3.00');
});

test('says which fields are invalid', async () => {
  assertInvalid(await call('POST', '/api/products', {}), 'name', 'price');
  assertInvalid(await call('POST', '/api/products', { name: '   ', price: '1' }), 'name');
  assertInvalid(await call('POST', '/api/products', { name: 'x'.repeat(121), price: '1' }), 'name');
  for (const price of ['-1', '1.999', 'abc', '1000000000000']) {
    assertInvalid(await call('POST', '/api/products', { name: `Bad ${run}`, price }), 'price');
  }
});

test('refuses a duplicate, even when two arrive together', async () => {
  const all = await Promise.all([create('Twin'), create('Twin')]);
  assert.deepEqual(all.map((r) => r.status).sort(), [201, 409]);
  assertProblem(all.find((r) => r.status === 409), 409);
});

test('lists in pages, in a stable order', async () => {
  for (const name of ['Page C', 'Page A', 'Page B']) await create(name);
  const first = await list({ search: `page`, pageSize: 2 });
  assert.equal(first.status, 200);
  assert.deepEqual([first.body.page, first.body.pageSize], [1, 2]);

  const mine = { search: run, pageSize: 100 };
  const names = (await list(mine)).body.items.map((p) => p.name).filter((n) => n.startsWith('Page'));
  assert.deepEqual(names, [`Page A ${run}`, `Page B ${run}`, `Page C ${run}`]);

  const beyond = await list({ search: run, page: 1000 });
  assert.equal(beyond.status, 200);
  assert.deepEqual(beyond.body.items, []);
  assert.ok(beyond.body.total >= 3);
});

test('limits the page', async () => {
  assertInvalid(await list({ pageSize: 101 }), 'pageSize');
  assertInvalid(await list({ page: 0 }), 'page');
  assertInvalid(await list({ page: 'x' }), 'page');
  assert.equal((await list({})).body.pageSize, 20);
});

test('search ignores case and takes wildcards literally', async () => {
  await create('50% Off');
  assert.equal((await list({ search: `OFF ${run}` })).body.total, 1);
  assert.equal((await list({ search: `50% off ${run}` })).body.total, 1);
  assert.equal((await list({ search: `5_% off ${run}` })).body.total, 0);
});

test('updates only what was sent', async () => {
  const { body: product } = await create('Update');
  const updated = await call('PATCH', `/api/products/${product.id}`, { price: '12' });
  assert.equal(updated.status, 200);
  assert.deepEqual([updated.body.name, updated.body.price], [product.name, '12.00']);
  assertInvalid(await call('PATCH', `/api/products/${product.id}`, { name: '' }), 'name');

  await create('Taken');
  assertProblem(await call('PATCH', `/api/products/${product.id}`, { name: `Taken ${run}` }), 409);
});

test('deletes', async () => {
  const { body: product } = await create('Delete');
  assert.equal((await call('DELETE', `/api/products/${product.id}`)).status, 204);
  assertProblem(await call('GET', `/api/products/${product.id}`), 404);
  assertProblem(await call('DELETE', `/api/products/${product.id}`), 404);
});

test('an id that does not exist is 404, and a malformed one is invalid', async () => {
  const id = '01890a5d-ac96-774b-bcce-b302099a8057';
  for (const [method, body] of [['GET'], ['PATCH', { price: '1' }], ['DELETE']]) {
    assertProblem(await call(method, `/api/products/${id}`, body), 404);
  }
  assertProblem(await call('GET', '/api/products/abc'), 422);
});

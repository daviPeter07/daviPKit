// What every backend of the kit must do, whatever the framework. Runs against
// an API that is already up and whose database may be changed.
//
//   node --test test/contract/contract.test.mjs
//
// For a project with login, create admin@example.com (admin) and
// viewer@example.com (viewer) and put the password of both in API_PASSWORD.
// Without it, the tests about login are skipped.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { before, test } from 'node:test';

const base = process.env.API_URL ?? 'http://localhost:3001';
const run = randomUUID().slice(0, 8); // keeps the data of each run apart

const password = process.env.API_PASSWORD;
const withLogin = { skip: !password };
let admin;

// Sends the session of the administrator, unless the test says otherwise.
async function call(method, path, body, cookie = admin) {
  const response = await fetch(base + path, {
    method,
    headers: { ...(body !== undefined && { 'content-type': 'application/json' }), ...(cookie && { cookie }) },
    body: typeof body === 'string' || body === undefined ? body : JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    type: response.headers.get('content-type') ?? '',
    headers: response.headers,
    body: text && JSON.parse(text),
  };
}

const login = (email, secret = password) => call('POST', '/api/auth/login', { email, password: secret }, null);
const cookieOf = (response) => response.headers.getSetCookie()[0].split(';')[0];

before(async () => {
  if (password) admin = cookieOf(await login('admin@example.com'));
});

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
  assert.equal((await call('GET', '/health', undefined, null)).status, 200);
});

test('login answers the profile and a cookie that scripts and other sites cannot use', withLogin, async () => {
  const response = await login('  Admin@Example.com ');
  assert.equal(response.status, 200);
  const { id, name, ...profile } = response.body;
  assert.ok(id && name);
  assert.deepEqual(
    { ...profile, permissions: profile.permissions.sort() },
    { email: 'admin@example.com', role: 'admin', permissions: ['products:read', 'products:write'] },
  );
  const cookie = response.headers.getSetCookie()[0];
  assert.match(cookie, /^session=/);
  assert.match(cookie, /; HttpOnly/i);
  assert.match(cookie, /; SameSite=Lax/i);
  assert.match(cookie, /; Path=\/(;|$)/i);

  const me = await call('GET', '/api/auth/me', undefined, cookieOf(response));
  assert.equal(me.status, 200);
  assert.deepEqual(me.body, response.body);
});

test('a wrong password and an unknown e-mail get the same answer', withLogin, async () => {
  const wrong = await login('viewer@example.com', 'wrong password');
  const unknown = await login(`nobody-${run}@example.com`);
  assertProblem(wrong, 401);
  assertProblem(unknown, 401);
  assert.deepEqual(wrong.body, unknown.body);
  assert.equal(wrong.headers.getSetCookie().length, 0);
});

test('login says which fields are invalid', withLogin, async () => {
  assertInvalid(await call('POST', '/api/auth/login', {}, null), 'email', 'password');
  assertInvalid(await login('not-an-email'), 'email');
});

test('blocks an e-mail after five attempts, even at the same time', withLogin, async () => {
  const email = `attack-${run}@example.com`;
  const all = await Promise.all(Array.from({ length: 12 }, () => login(email, 'guess')));
  assert.equal(all.filter((r) => r.status === 401).length, 5);
  const blocked = all.find((r) => r.status === 429);
  assertProblem(blocked, 429);
  assert.ok(Number(blocked.headers.get('retry-after')) > 0);
  assert.equal((await login('admin@example.com')).status, 200);
});

test('logout ends the session on the server', withLogin, async () => {
  const cookie = cookieOf(await login('admin@example.com'));
  assert.equal((await call('POST', '/api/auth/logout', undefined, cookie)).status, 204);
  assertProblem(await call('GET', '/api/auth/me', undefined, cookie), 401);
  assert.equal((await call('POST', '/api/auth/logout', undefined, null)).status, 204);
});

test('without a valid session every route answers 401', withLogin, async () => {
  const id = randomUUID();
  for (const cookie of [null, 'session=invented', 'session=']) {
    assertProblem(await call('GET', '/api/auth/me', undefined, cookie), 401);
    assertProblem(await call('GET', '/api/products', undefined, cookie), 401);
    assertProblem(await call('GET', `/api/products/${id}`, undefined, cookie), 401);
    assertProblem(await call('POST', '/api/products', {}, cookie), 401);
    assertProblem(await call('PATCH', `/api/products/${id}`, {}, cookie), 401);
    assertProblem(await call('DELETE', `/api/products/${id}`, undefined, cookie), 401);
  }
});

test('a viewer reads and does not change', withLogin, async () => {
  const viewer = cookieOf(await login('viewer@example.com'));
  const { body: product } = await create('Protected');
  assert.equal((await call('GET', '/api/products', undefined, viewer)).status, 200);
  assertProblem(await call('POST', '/api/products', { name: 'x', price: '1' }, viewer), 403);
  assertProblem(await call('PATCH', `/api/products/${product.id}`, { price: '1' }, viewer), 403);
  assertProblem(await call('DELETE', `/api/products/${product.id}`, undefined, viewer), 403);
  assert.deepEqual((await call('GET', `/api/products/${product.id}`)).body, product);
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

test('takes only the right type of each field', async () => {
  const name = `Typed ${run}`;
  assertInvalid(await call('POST', '/api/products', { name, price: 10.5 }), 'price');
  assertInvalid(await call('POST', '/api/products', { name: 5, price: '1' }), 'name');
  assertInvalid(await call('POST', '/api/products', { name, price: '1', active: 'true' }), 'active');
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

test('search ignores accents and case, and the order does too', async () => {
  for (const name of ['Órgão', 'Pão', 'orégano']) await create(name);
  for (const search of ['orgao', 'ÓRGÃO', 'órgao']) {
    assert.equal((await list({ search: `${search} ${run}` })).body.total, 1, search);
  }
  const { items } = (await list({ search: run, pageSize: 100 })).body;
  const names = items.map((p) => p.name.replace(` ${run}`, '')).filter((n) => ['Órgão', 'Pão', 'orégano'].includes(n));
  assert.deepEqual(names, ['orégano', 'Órgão', 'Pão']);
});

test('filters by situation', async () => {
  const { body: product } = await create('Seasonal');
  assert.equal(product.active, true);
  const search = `Seasonal ${run}`;
  const updated = await call('PATCH', `/api/products/${product.id}`, { active: false });
  assert.equal(updated.body.active, false);
  assert.equal((await list({ search, active: true })).body.total, 0);
  assert.equal((await list({ search, active: false })).body.total, 1);
  assert.equal((await list({ search })).body.total, 1);
  assertInvalid(await list({ active: 'maybe' }), 'active');
});

test('search takes wildcards literally', async () => {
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

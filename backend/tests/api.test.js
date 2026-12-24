// End-to-end API checks against an in-memory MongoDB filled with the demo data from seed.js.
// Run from backend/: npm test
process.env.USE_MEMORY_DB = 'true';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { app, connectDB, disconnectDB } = require('../server');

let server;
let baseUrl;

const api = async (method, path, { token, body } = {}) => {
  const res = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
};

const login = async (email) => {
  const { status, data } = await api('POST', '/auth/login', { body: { email, password: 'password123' } });
  assert.equal(status, 200, `login failed for ${email}`);
  return data;
};

before(async () => {
  await connectDB();
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await disconnectDB();
});

test('health check responds', async () => {
  const { status } = await api('GET', '/health');
  assert.equal(status, 200);
});

test('sign-up always creates a student, even if the request asks for owner', async () => {
  const { status, data } = await api('POST', '/auth/register', {
    body: {
      name: 'Test Student',
      email: 'New.Student@Example.com',
      password: 'secret123',
      role: 'owner',
      collegeId: 'CS2026042',
    },
  });
  assert.equal(status, 201);
  assert.equal(data.role, 'customer');
  assert.equal(data.email, 'new.student@example.com');
  assert.equal(data.collegeId, 'CS2026042');

  const ownerList = await api('GET', '/orders', { token: data.token });
  assert.equal(ownerList.status, 403);
});

test('sign-up rejects a duplicate email in any letter case', async () => {
  const { status } = await api('POST', '/auth/register', {
    body: { name: 'Copy', email: 'STUDENT@quickbite.com', password: 'secret123' },
  });
  assert.equal(status, 400);
});

test('login rejects a wrong password and a query object as the email', async () => {
  const wrong = await api('POST', '/auth/login', { body: { email: 'student@quickbite.com', password: 'nope' } });
  assert.equal(wrong.status, 401);

  const injected = await api('POST', '/auth/login', { body: { email: { $gt: '' }, password: 'password123' } });
  assert.equal(injected.status, 401);
});

test('an order goes from student cart to the owner queue, priced on the server', async () => {
  const student = await login('student@quickbite.com');
  const owner = await login('owner@quickbite.com');
  assert.equal(student.role, 'customer');
  assert.equal(owner.role, 'owner');

  const menu = await api('GET', '/menu');
  assert.equal(menu.status, 200);
  const item = menu.data.items.find((i) => i.isAvailable !== false);
  assert.ok(item, 'seeded menu has an available item');

  const added = await api('POST', '/cart/add', { token: student.token, body: { foodItemId: item._id, quantity: 2 } });
  assert.equal(added.status, 200);

  const placed = await api('POST', '/orders', { token: student.token, body: { paymentMethod: 'cash' } });
  assert.equal(placed.status, 201);
  const order = placed.data.order;
  assert.equal(order.totalAmount, item.price * 2);
  assert.equal(order.status, 'placed');
  assert.equal(order.paymentStatus, 'cash_due');

  const queue = await api('GET', '/orders?status=placed', { token: owner.token });
  assert.ok(queue.data.orders.some((o) => o._id === order._id), 'owner sees the new order');

  const updated = await api('PATCH', `/orders/${order._id}/status`, { token: owner.token, body: { status: 'ready' } });
  assert.equal(updated.status, 200);

  const tracked = await api('GET', `/orders/${order._id}`, { token: student.token });
  assert.equal(tracked.data.order.status, 'ready');

  const notes = await api('GET', '/users/notifications', { token: student.token });
  assert.equal(notes.status, 200);
});

test('a student cannot change order status', async () => {
  const student = await login('student@quickbite.com');
  const { status } = await api('PATCH', '/orders/000000000000000000000000/status', {
    token: student.token,
    body: { status: 'completed' },
  });
  assert.equal(status, 403);
});

test('categories list returns the seeded categories', async () => {
  const { status, data } = await api('GET', '/categories');
  assert.equal(status, 200);
  assert.equal(data.categories.length, 8);
});

test('digital orders are simulations even when the client claims payment', async () => {
  const { token } = await login('student@quickbite.com');
  const menu = await api('GET', '/menu');
  const item = menu.data.items.find(i => i.isAvailable !== false);
  for (const paymentMethod of ['upi', 'card', 'wallet']) {
    const added = await api('POST', '/cart/add', { token, body: { foodItemId: item._id, quantity: 1 } });
    assert.equal(added.status, 200);
    const invalid = await api('POST', '/orders', { token, body: { paymentMethod: 'paid' } });
    assert.equal(invalid.status, 400);
    const placed = await api('POST', '/orders', {
      token, body: { paymentMethod, paymentStatus: 'paid', paid: true }
    });
    assert.equal(placed.status, 201);
    const { order } = placed.data;
    assert.equal(order.paymentMethod, paymentMethod);
    assert.equal(order.paymentStatus, 'simulated');
    assert.equal(order.paid, undefined);
    const tracked = await api('GET', '/orders/' + order._id, { token });
    assert.equal(tracked.data.order.paymentStatus, 'simulated');
  }
});

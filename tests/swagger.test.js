// Smoke test dokumentasi OpenAPI, Swagger UI, lazy DB init, parity route, dan proteksi JWT tanpa DB sungguhan.
const assert = require('node:assert/strict');
const test = require('node:test');

process.env.NODE_ENV = 'development';
process.env.DB_DIALECT = 'postgres';
process.env.DB_USER = 'postgres';
process.env.DB_DATABASE = 'makanyuk_test';
process.env.DB_HOST = '127.0.0.1';
process.env.JWT_SECRET = 'test-access-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
process.env.JWT_ACCESS_EXPIRES = '15m';
process.env.JWT_REFRESH_EXPIRES = '1d';

let databaseCalls = 0;
const dbConnectPath = require.resolve('../config/db');
require.cache[dbConnectPath] = {
  id: dbConnectPath,
  filename: dbConnectPath,
  loaded: true,
  exports: async () => { databaseCalls += 1; }
};

const app = require('../server');
const db = require('../models');
const authRoutes = require('../routes/authRoutes');
const userRoutes = require('../routes/userRoutes');
const jadwalRoutes = require('../routes/jadwalRoutes');
const logRoutes = require('../routes/logRoutes');
const masterRoutes = require('../routes/masterRoutes');

const ambilOperasi = (router, prefix = '') => (
  router.stack
    .filter((layer) => layer.route)
    .flatMap((layer) => (
      Object.keys(layer.route.methods).map((method) => (
        `${method} ${prefix}${layer.route.path.replace(/:(\w+)/g, '{$1}')}`
      ))
    ))
);

test('Swagger, OpenAPI, lazy DB init, parity route, JWT, dan smoke check HTTP', async () => {
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    const base = `http://127.0.0.1:${server.address().port}`;

    const rootRes = await fetch(`${base}/`, { redirect: 'manual' });
    assert.equal(rootRes.status, 302);
    assert.equal(rootRes.headers.get('location'), '/api-docs');

    const docs = await fetch(`${base}/api-docs`);
    assert.equal(docs.status, 200);
    assert.match(await docs.text(), /SwaggerUIBundle/);

    const openApiRes = await fetch(`${base}/openapi.json`);
    assert.equal(openApiRes.status, 200);
    const spec = await openApiRes.json();
    assert.equal(spec.openapi, '3.0.3');
    assert.equal(spec.servers[0].url, '/api/v1');

    const statusRes = await fetch(`${base}/api/v1/status`);
    assert.equal(statusRes.status, 200);
    assert.equal((await statusRes.json()).data.layanan, 'MakanYuk API');
    assert.equal(databaseCalls, 0);

    const actual = [
      'get /status',
      ...ambilOperasi(authRoutes, '/auth'),
      ...ambilOperasi(userRoutes),
      ...ambilOperasi(jadwalRoutes),
      ...ambilOperasi(logRoutes),
      ...ambilOperasi(masterRoutes)
    ];
    const documented = Object.entries(spec.paths)
      .flatMap(([p, ops]) => Object.keys(ops).map((m) => `${m} ${p}`));

    assert.deepEqual(documented.sort(), actual.sort());
    assert.equal(documented.length, 45);

    const publik = ['/status', '/auth/login', '/auth/refresh'];
    for (const [p, ops] of Object.entries(spec.paths)) {
      for (const op of Object.values(ops)) {
        assert.deepEqual(op.security, publik.includes(p) ? [] : [{ bearerAuth: [] }]);
      }
    }

    const verifyRefs = (node) => {
      if (!node || typeof node !== 'object') return;
      if (node.$ref) {
        const [, , section, name] = node.$ref.split('/');
        assert.ok(spec.components[section]?.[name], `Ref tidak ditemukan: ${node.$ref}`);
      }
      for (const child of Object.values(node)) verifyRefs(child);
    };
    verifyRefs(spec);

    const adminRes = await fetch(`${base}/api/v1/admin`);
    assert.equal(adminRes.status, 401);
    assert.equal((await adminRes.json()).pesan, 'Token tidak ditemukan');
    assert.equal(databaseCalls, 1);

    const cronRes = await fetch(`${base}/api/v1/log/hapus-lama`);
    assert.equal(cronRes.status, 401);
    assert.equal((await cronRes.json()).pesan, 'Token tidak ditemukan');
    assert.equal(databaseCalls, 1);

    const regRes = await fetch(`${base}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    });
    assert.equal(regRes.status, 401);
    assert.equal((await regRes.json()).pesan, 'Token tidak ditemukan');
    assert.equal(databaseCalls, 1);

    const loginRes = await fetch(`${base}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    });
    assert.equal(loginRes.status, 400);
    assert.equal((await loginRes.json()).pesan, 'Data tidak valid');

    const notFoundRes = await fetch(`${base}/api/v1/tidak-ada`);
    assert.equal(notFoundRes.status, 404);
    assert.equal((await notFoundRes.json()).pesan, 'Rute tidak ditemukan');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await db.sequelize.close();
  }
});

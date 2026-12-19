import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { connectDatabase, disconnectDatabase } from '../../config/db.js';
import { createApp } from '../../app.js';
import { ensureDefaultOwnerSeed } from './auth.service.js';

process.env.NODE_ENV = 'test';
process.env.USE_MEMORY_DB = 'true';

describe('Auth, RBAC, and Audit Log Integration', () => {
  const app = createApp();
  let ownerAccessToken = '';
  let staffAccessToken = '';
  let refreshCookie = '';
  let createdStaffId = '';

  before(async () => {
    await connectDatabase({ forceMemory: true });
    await ensureDefaultOwnerSeed();
  });

  after(async () => {
    await disconnectDatabase();
  });

  it('logs in seeded OWNER and sets httpOnly refresh cookie', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'owner', password: 'password123' })
      .expect(200);

    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.role, 'OWNER');
    assert.ok(res.body.data.accessToken);
    ownerAccessToken = res.body.data.accessToken;

    const cookies = res.headers['set-cookie'];
    assert.ok(Array.isArray(cookies) && cookies.length > 0);
    refreshCookie = cookies[0];
    assert.match(refreshCookie, /hf_refresh_token=/);
    assert.match(refreshCookie, /HttpOnly/i);
  });

  it('refreshes access token and rotates refresh cookie', async () => {
    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [refreshCookie])
      .expect(200);

    assert.equal(res.body.success, true);
    assert.ok(res.body.data.accessToken);
    ownerAccessToken = res.body.data.accessToken;

    // Reusing old refresh token must fail
    await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [refreshCookie])
      .expect(401);

    const newCookies = res.headers['set-cookie'];
    assert.ok(Array.isArray(newCookies) && newCookies.length > 0);
    refreshCookie = newCookies[0];
  });

  it('allows OWNER to create STAFF account and enforces RBAC', async () => {
    const createRes = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${ownerAccessToken}`)
      .send({
        username: 'staff01',
        fullName: 'สมชาย หน้าคอก',
        phone: '0891112222',
        password: 'staffpassword',
        role: 'STAFF',
        assignedBarnIds: ['barn-1'],
      })
      .expect(201);

    assert.equal(createRes.body.data.username, 'staff01');
    assert.equal(createRes.body.data.role, 'STAFF');
    createdStaffId = createRes.body.data.id;

    // Login as STAFF
    const staffLogin = await request(app)
      .post('/api/auth/login')
      .send({ identifier: '0891112222', password: 'staffpassword' })
      .expect(200);

    staffAccessToken = staffLogin.body.data.accessToken;

    // STAFF can access /auth/me
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${staffAccessToken}`)
      .expect(200);
    assert.equal(meRes.body.data.username, 'staff01');

    // STAFF is forbidden from listing or creating users
    await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${staffAccessToken}`)
      .expect(403);

    await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${staffAccessToken}`)
      .send({
        username: 'hacker',
        fullName: 'Unauthorized',
        password: 'password123',
        role: 'OWNER',
      })
      .expect(403);
  });

  it('records audit logs and allows OWNER to disable a user', async () => {
    await request(app)
      .patch(`/api/users/${createdStaffId}`)
      .set('Authorization', `Bearer ${ownerAccessToken}`)
      .send({ isActive: false })
      .expect(200);

    // Disabled staff cannot access /auth/me anymore
    await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${staffAccessToken}`)
      .expect(401);

    const auditRes = await request(app)
      .get('/api/audit-logs')
      .set('Authorization', `Bearer ${ownerAccessToken}`)
      .expect(200);

    assert.ok(Array.isArray(auditRes.body.data));
    assert.ok(auditRes.body.data.length >= 3);
  });
});

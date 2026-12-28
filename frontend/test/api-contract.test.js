import test from 'node:test';
import assert from 'node:assert/strict';
import { unwrapResponse } from '../src/api/response.js';
import { mockRequest } from '../src/mocks/api.js';

test('Spring pages populate workspace lists and retain pagination', () => {
  const items = [{ id: 7, title: 'Frontend Engineer' }];
  const result = unwrapResponse({ status: 200, data: { success: true, data: { content: items, number: 2, size: 10, totalPages: 3, totalElements: 21 } } });
  assert.deepEqual(result.items, items);
  assert.equal(result.page, 2);
  assert.equal(result.totalElements, 21);
  assert.equal(result.totalPages, 3);
});

test('existing application pages and ordinary data retain their contract', () => {
  const page = { items: [{ id: 1 }], page: 0, totalElements: 1 };
  assert.deepEqual(unwrapResponse({ status: 200, data: { data: page } }), page);
  assert.deepEqual(unwrapResponse({ status: 200, data: { data: ['CANDIDATE'] } }), ['CANDIDATE']);
  assert.equal(unwrapResponse({ status: 204 }), null);
});

test('every mock shortcut authenticates the selected role and restores its session', async () => {
  const access = await mockRequest('get', '/api/public/demo-accounts');
  assert.equal(access.accounts.length, 4);
  for (const account of access.accounts) {
    await mockRequest('post', '/api/auth/logout');
    const user = await mockRequest('post', '/api/auth/login', { email: account.email, password: access.password });
    assert.equal(user.email, account.email);
    assert.ok(user.roles.includes(account.role === 'PENDING_RECRUITER' ? 'RECRUITER' : account.role));
    assert.deepEqual(await mockRequest('get', '/api/auth/me'), user);
    if (account.role === 'PENDING_RECRUITER') assert.equal(user.approvalStatus, 'PENDING_APPROVAL');
  }
});

test('mock job filters match the public search contract', async () => {
  const remote = await mockRequest('get', '/api/public/jobs', undefined, { params: { workMode: 'REMOTE', jobType: 'FULL_TIME', search: 'Cedar' } });
  assert.equal(remote.items.length, 1);
  assert.equal(remote.items[0].workMode, 'REMOTE');
  assert.equal(remote.items[0].companyName, 'Cedar Health');
  const contract = await mockRequest('get', '/api/public/jobs', undefined, { params: { jobType: 'CONTRACT' } });
  assert.equal(contract.items.length, 0);
});

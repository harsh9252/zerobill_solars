import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  postUpdateSchema,
  uploadDocumentsSchema,
  updateMilestoneSchema,
  scheduleProjectSchema,
  cancelProjectSchema,
  adminListProjectsSchema,
} from '../src/modules/projects/schema.js';
import {
  listThreadsSchema,
  listMessagesSchema,
  sendMessageSchema,
  markReadSchema,
} from '../src/modules/chat/schema.js';
import { payScheduleSchema } from '../src/modules/payments/schema.js';

test('Phase 9 Project Schemas', async (t) => {
  await t.test('validates postUpdateSchema', () => {
    const parsed = postUpdateSchema.body.parse({
      title: 'Inverter Mounting',
      description: 'Mounted 5kW hybrid inverter',
      progressPct: '45',
    });
    assert.equal(parsed.progressPct, 45);
    assert.equal(parsed.title, 'Inverter Mounting');
  });

  await t.test('validates uploadDocumentsSchema', () => {
    const parsed = uploadDocumentsSchema.body.parse({
      docType: 'warranty',
      title: 'Panel Warranty PDF',
      milestoneId: '12',
    });
    assert.equal(parsed.docType, 'warranty');
    assert.equal(parsed.milestoneId, 12);
  });

  await t.test('validates updateMilestoneSchema', () => {
    const p = updateMilestoneSchema.params.parse({ code: 'ZBE-00001', id: '3' });
    const b = updateMilestoneSchema.body.parse({
      status: 'completed',
      dueOn: '2026-12-20',
      payMode: 'full',
      receivedAmount: '135000',
    });
    assert.equal(p.id, 3);
    assert.equal(b.status, 'completed');
    assert.equal(b.receivedAmount, 135000);
  });

  await t.test('validates scheduleProjectSchema', () => {
    const b = scheduleProjectSchema.body.parse({
      scheduledStart: '2026-12-10',
      expectedCompletionAt: '2026-12-30',
      milestones: [{ id: 1, dueOn: '2026-12-15' }],
    });
    assert.equal(b.scheduledStart, '2026-12-10');
    assert.equal(b.milestones[0].id, 1);
  });

  await t.test('validates cancelProjectSchema', () => {
    const b = cancelProjectSchema.body.parse({
      reason: 'Personal reasons',
      description: 'Postponing solar installation for 6 months',
    });
    assert.equal(b.reason, 'Personal reasons');
  });

  await t.test('validates adminListProjectsSchema pending & delayed flags', () => {
    const q = adminListProjectsSchema.query.parse({ delayed: 'true', pending: 'false' });
    assert.equal(q.delayed, true);
    assert.equal(q.pending, false);
  });
});

test('Phase 9 Chat & Payment Schemas', async (t) => {
  await t.test('validates listThreadsSchema & listMessagesSchema', () => {
    const tq = listThreadsSchema.query.parse({ status: 'ongoing', search: 'SunGrid' });
    assert.equal(tq.status, 'ongoing');
    const mp = listMessagesSchema.params.parse({ id: '7' });
    const mq = listMessagesSchema.query.parse({ after: '15', limit: '30' });
    assert.equal(mp.id, 7);
    assert.equal(mq.after, 15);
    assert.equal(mq.limit, 30);
  });

  await t.test('validates sendMessageSchema & markReadSchema', () => {
    const sb = sendMessageSchema.body.parse({ body: 'Call me on 9876543210 or test@example.com' });
    assert.ok(sb.body.includes('9876543210'));
    const rb = markReadSchema.body.parse({ lastReadMessageId: '42' });
    assert.equal(rb.lastReadMessageId, 42);
  });

  await t.test('validates payScheduleSchema', () => {
    const pb = payScheduleSchema.body.parse({ method: 'online', amount: '50000', idempotencyKey: 'idem-123' });
    assert.equal(pb.method, 'online');
    assert.equal(pb.amount, 50000);
  });
});

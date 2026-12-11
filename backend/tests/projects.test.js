import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { resolveMilestoneItems } from '../src/modules/projects/milestones.js';
import { generateAgreementPdf } from '../src/utils/agreementPdf.js';
import { finalizeBidSchema } from '../src/modules/bids/schema.js';
import { reassignVendorSchema, adminListProjectsSchema } from '../src/modules/projects/schema.js';

test('Phase 8 Milestone Template Resolution', async (t) => {
  await t.test('uses commercial > 100 kW template when capacity exceeds 100', async () => {
    const mockConn = {
      async query(sql) {
        if (sql.includes('FROM milestone_templates')) {
          return [[
            { id: 1, code: 'residential', property_type: 'residential', min_kw: null, max_kw: null, is_vendor_defined: 0 },
            { id: 2, code: 'commercial_upto_100', property_type: 'commercial', min_kw: 0, max_kw: 100, is_vendor_defined: 0 },
            { id: 3, code: 'commercial_above_100', property_type: 'commercial', min_kw: 100.01, max_kw: null, is_vendor_defined: 0 },
          ]];
        }
        return [[
          { seq: 1, title: 'Advance', description: 'Stage 1', percent: 20, is_final: 0 },
          { seq: 2, title: 'Material', description: 'Stage 2', percent: 20, is_final: 0 },
          { seq: 3, title: 'Install', description: 'Stage 3', percent: 40, is_final: 0 },
          { seq: 4, title: 'Complete', description: 'Stage 4', percent: 15, is_final: 0 },
          { seq: 5, title: 'Final', description: 'Stage 5', percent: 5, is_final: 1 },
        ]];
      },
    };

    const items = await resolveMilestoneItems(mockConn, {
      propertyType: 'commercial',
      capacityKw: 150,
      totalAmount: 1000000,
    });
    assert.equal(items.length, 5);
    const total = items.reduce((sum, m) => sum + m.amount, 0);
    assert.equal(total, 1000000);
    assert.equal(items[4].isFinal, true);
  });

  await t.test('uses vendor payment terms for industrial projects', async () => {
    const mockConn = { async query() { return [[]]; } };
    const items = await resolveMilestoneItems(mockConn, {
      propertyType: 'industrial',
      capacityKw: 500,
      totalAmount: 2500001,
      bidPaymentTerms: [
        { title: 'Mobilization', percent: 30 },
        { title: 'Dispatch', percent: 40 },
        { title: 'Commissioning', percent: 30, isFinal: true },
      ],
    });
    assert.equal(items.length, 3);
    assert.equal(items[0].title, 'Mobilization');
    assert.equal(items[2].isFinal, true);
    const sum = items.reduce((s, m) => s + m.amount, 0);
    assert.equal(Math.round(sum * 100) / 100, 2500001);
  });
});

test('Phase 8 Schemas Validation', async (t) => {
  await t.test('validates finalizeBidSchema', () => {
    const parsed = finalizeBidSchema.params.parse({ id: '4001' });
    assert.equal(parsed.id, 4001);
  });

  await t.test('validates reassignVendorSchema with newBidId or reason only', () => {
    const p1 = reassignVendorSchema.body.parse({ newBidId: 4002, reason: 'Vendor delayed' });
    assert.equal(p1.newBidId, 4002);
    const p2 = reassignVendorSchema.body.parse({ reason: 'no_response' });
    assert.equal(p2.reason, 'no_response');
  });

  await t.test('validates adminListProjectsSchema delayed boolean coercion', () => {
    const q = adminListProjectsSchema.query.parse({ delayed: 'true', page: '2' });
    assert.equal(q.delayed, true);
    assert.equal(q.page, 2);
  });
});

test('Phase 8 Agreement PDF Generator', async () => {
  const pdf = await generateAgreementPdf({
    projectCode: 'ZBE-TEST-000001',
    version: 1,
    title: '5 kW Rooftop Solar',
    propertyType: 'residential',
    systemType: 'on_grid',
    capacityKw: 5,
    totalAmount: 272000,
    platformFee: 2500,
    customer: { fullName: 'Test Customer', phone: '9999900001', city: 'Chandigarh', state: 'Chandigarh' },
    vendor: { companyName: 'SunGrid Power', phone: '9999900011', city: 'Chandigarh', state: 'Chandigarh' },
    bid: { panelBrand: 'Adani 545W', inverterBrand: 'Growaat', cableBrand: 'Polycab', warrantyYears: 25, installWeeks: 3 },
    milestones: [
      { seq: 1, title: 'Advance', percent: 50, amount: 136000, isFinal: false },
      { seq: 2, title: 'Final approval', percent: 50, amount: 136000, isFinal: true },
    ],
  });

  assert.ok(pdf.filePath.startsWith('agreements/'));
  assert.ok(fs.existsSync(pdf.fullPath));
  assert.ok(pdf.sizeBytes > 500);
  fs.unlinkSync(pdf.fullPath);
});

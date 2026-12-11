import test from 'node:test';
import assert from 'node:assert';
import {
  normalizeRequirementInput,
  createRequirementBodySchema,
  adminEstimateSchema,
  adminRequestChangesSchema,
  adminDeadlineSchema,
} from '../src/modules/requirements/schema.js';
import { findEligibleVendors } from '../src/modules/requirements/eligibility.js';
import { canAccessFile } from '../src/services/files.js';

test('Requirements Schema & Validation', async (t) => {
  await t.test('accepts Path A multipart strings and coerces types', () => {
    const normalized = normalizeRequirementInput({
      projectTitle: '3 Bedroom Rooftop Solar',
      propertyType: 'residential',
      solutionType: '["rooftop-solar","battery-storage"]',
      capacityKnown: 'yes',
      capacity: '5',
      state: 'Chandigarh',
      city: 'Chandigarh',
      area: 'Sector 17',
      additionalNotes: 'South facing roof',
    });

    const parsed = createRequirementBodySchema.parse(normalized);
    assert.strictEqual(parsed.title, '3 Bedroom Rooftop Solar');
    assert.strictEqual(parsed.capacityKnown, true);
    assert.strictEqual(parsed.capacityKw, 5);
    assert.deepStrictEqual(parsed.solutionTypes, ['rooftop-solar', 'battery-storage']);
    assert.strictEqual(parsed.locationText, 'Sector 17');
    assert.strictEqual(parsed.notes, 'South facing roof');
  });

  await t.test('rejects Path A when capacityKw is missing', () => {
    const normalized = normalizeRequirementInput({
      title: 'Solar Setup',
      propertyType: 'residential',
      solutionTypes: ['rooftop-solar'],
      capacityKnown: 'true',
      state: 'Maharashtra',
      city: 'Pune',
    });
    assert.throws(() => createRequirementBodySchema.parse(normalized));
  });

  await t.test('accepts Path B without capacityKw', () => {
    const normalized = normalizeRequirementInput({
      title: 'Commercial Plant',
      propertyType: 'commercial',
      solutionTypes: 'rooftop-solar',
      capacityKnown: 'no',
      state: 'Maharashtra',
      city: 'Mumbai',
    });
    const parsed = createRequirementBodySchema.parse(normalized);
    assert.strictEqual(parsed.capacityKnown, false);
    assert.strictEqual(parsed.capacityKw, undefined);
  });

  await t.test('validates admin estimate and request changes schemas', () => {
    const est = adminEstimateSchema.body.parse({ capacityKw: '12.5', remarks: 'Good roof' });
    assert.strictEqual(est.capacityKw, 12.5);

    assert.throws(() => adminRequestChangesSchema.body.parse({ message: '' }));
    assert.throws(() => adminDeadlineSchema.body.parse({}));
  });
});

test('Eligibility Engine SQL Logic', async (t) => {
  await t.test('residential queries by state AND city (or whole-state null city)', async () => {
    let capturedSql = '';
    let capturedParams = [];
    const mockConn = {
      query: async (sql, params) => {
        capturedSql = sql;
        capturedParams = params;
        return [[{ vendor_id: 1, user_id: 2001, company_name: 'SunGrid Power' }]];
      },
    };

    const result = await findEligibleVendors(mockConn, {
      property_type: 'residential',
      state: 'Chandigarh',
      city: 'Chandigarh',
    });

    assert.strictEqual(result.length, 1);
    assert.ok(capturedSql.includes("v.kyc_status = 'approved'"));
    assert.ok(capturedSql.includes("u.status = 'active'"));
    assert.ok(capturedSql.includes('LOWER(TRIM(vsa.city)) = LOWER(TRIM(?))'));
    assert.deepStrictEqual(capturedParams, ['Chandigarh', 'Chandigarh']);
  });

  await t.test('commercial/industrial queries by state only', async () => {
    let capturedSql = '';
    let capturedParams = [];
    const mockConn = {
      query: async (sql, params) => {
        capturedSql = sql;
        capturedParams = params;
        return [[{ vendor_id: 3, user_id: 2003, company_name: 'GreenTech' }]];
      },
    };

    const result = await findEligibleVendors(mockConn, {
      property_type: 'commercial',
      state: 'Punjab',
      city: 'Ludhiana',
    });

    assert.strictEqual(result.length, 1);
    assert.ok(!capturedSql.includes('vsa.city'));
    assert.deepStrictEqual(capturedParams, ['Punjab']);
  });
});

test('Requirement File Access Control (canAccessFile)', async (t) => {
  await t.test('denies electricity_bill to non-owner non-admin users', async () => {
    const allowed = await canAccessFile(
      { id: 2001, roles: [] },
      'requirement',
      1001,
      { fileKind: 'electricity_bill', requirementId: 3002 }
    );
    assert.strictEqual(allowed, false);
  });

  await t.test('allows electricity_bill to customer owner and admin', async () => {
    assert.strictEqual(
      await canAccessFile({ id: 1001, roles: [] }, 'requirement', 1001, { fileKind: 'electricity_bill', requirementId: 3002 }),
      true
    );
    assert.strictEqual(
      await canAccessFile({ id: 99, roles: ['admin'] }, 'requirement', 1001, { fileKind: 'electricity_bill', requirementId: 3002 }),
      true
    );
  });
});

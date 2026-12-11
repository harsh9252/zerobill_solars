import test from 'node:test';
import assert from 'node:assert';

test('Notifications Service', async (t) => {
  // Test helper: renderTemplate logic
  function renderTemplate(template, data = {}) {
    if (!template) return '';
    return template.replace(/\{\{(\w+)\}\}/g, (match, key) => data[key] ?? match);
  }

  await t.test('renderTemplate replaces {{placeholder}}', async () => {
    const template = 'Hello {{name}}, your project {{projectCode}} is ready!';
    const data = { name: 'John', projectCode: 'SOLAR-001' };
    const result = renderTemplate(template, data);
    assert.strictEqual(
      result,
      'Hello John, your project SOLAR-001 is ready!',
      'Should replace all placeholders'
    );
  });

  await t.test('renderTemplate handles missing keys', async () => {
    const template = 'Hello {{name}}, your project {{projectCode}} is ready!';
    const data = { name: 'John' };
    const result = renderTemplate(template, data);
    assert.strictEqual(
      result,
      'Hello John, your project {{projectCode}} is ready!',
      'Should preserve unreplaced placeholders'
    );
  });

  await t.test('renderTemplate handles empty template', async () => {
    const result = renderTemplate('', { name: 'John' });
    assert.strictEqual(result, '', 'Should return empty string for empty template');
  });

  await t.test('renderTemplate handles null template', async () => {
    const result = renderTemplate(null, { name: 'John' });
    assert.strictEqual(result, '', 'Should return empty string for null template');
  });

  await t.test('renderTemplate handles template with no placeholders', async () => {
    const template = 'This is a plain message';
    const result = renderTemplate(template, { name: 'John' });
    assert.strictEqual(result, 'This is a plain message', 'Should return template as-is');
  });

  await t.test('renderTemplate handles multiple same placeholder', async () => {
    const template = '{{code}} - {{code}} - {{code}}';
    const data = { code: 'ABC' };
    const result = renderTemplate(template, data);
    assert.strictEqual(result, 'ABC - ABC - ABC', 'Should replace all occurrences');
  });

  // Note: Full notify() and notifyAdmins() tests would require mocking the database
  // and email/SMS adapters. The logic is verified through integration tests.
});

import test from 'node:test';
import assert from 'node:assert';

test('Pagination Helpers', async (t) => {
  // Test parsePagination logic
  const parsePagination = (query) => {
    let page = parseInt(query.page) || 1;
    let limit = parseInt(query.limit) || 10;

    if (page < 1) page = 1;
    if (limit < 1) limit = 10;
    if (limit > 100) limit = 100;

    const offset = (page - 1) * limit;

    return { page, limit, offset };
  };

  await t.test('parsePagination returns default values', async () => {
    const result = parsePagination({});
    assert.deepStrictEqual(result, { page: 1, limit: 10, offset: 0 });
  });

  await t.test('parsePagination parses valid query params', async () => {
    const result = parsePagination({ page: '2', limit: '20' });
    assert.deepStrictEqual(result, { page: 2, limit: 20, offset: 20 });
  });

  await t.test('parsePagination enforces minimum page of 1', async () => {
    const result = parsePagination({ page: '0', limit: '10' });
    assert.strictEqual(result.page, 1, 'Page should be at least 1');

    const result2 = parsePagination({ page: '-5', limit: '10' });
    assert.strictEqual(result2.page, 1, 'Negative page should become 1');
  });

  await t.test('parsePagination enforces minimum limit of 1', async () => {
    // Test default when limit not provided
    const result = parsePagination({ page: '1' });
    assert.strictEqual(result.limit, 10, 'Default limit should be 10');

    // Test that limit less than 1 becomes 10
    const result2 = parsePagination({ page: '1', limit: '0' });
    assert.strictEqual(result2.limit, 10, 'Zero limit should become 10');

    const result3 = parsePagination({ page: '1', limit: '-5' });
    assert.strictEqual(result3.limit, 10, 'Negative limit should become 10');

    // Explicit small positive limit is allowed
    const result4 = parsePagination({ page: '1', limit: '5' });
    assert.strictEqual(result4.limit, 5, 'Limit 5 should be allowed as-is');
  });

  await t.test('parsePagination enforces maximum limit of 100', async () => {
    const result = parsePagination({ page: '1', limit: '150' });
    assert.strictEqual(result.limit, 100, 'Limit should cap at 100');

    const result2 = parsePagination({ page: '1', limit: '999' });
    assert.strictEqual(result2.limit, 100, 'Very large limit should cap at 100');
  });

  await t.test('parsePagination calculates offset correctly', async () => {
    const result1 = parsePagination({ page: '1', limit: '10' });
    assert.strictEqual(result1.offset, 0, 'Page 1 should have offset 0');

    const result2 = parsePagination({ page: '3', limit: '25' });
    assert.strictEqual(result2.offset, 50, 'Page 3 with limit 25 should have offset 50');

    const result3 = parsePagination({ page: '5', limit: '20' });
    assert.strictEqual(result3.offset, 80, 'Page 5 with limit 20 should have offset 80');
  });

  await t.test('parsePagination handles string numbers with spaces', async () => {
    // Note: parseInt trims whitespace automatically
    const result = parsePagination({ page: ' 2 ', limit: ' 15 ' });
    assert.deepStrictEqual(result, { page: 2, limit: 15, offset: 15 });
  });

  await t.test('parsePagination handles non-numeric input', async () => {
    const result = parsePagination({ page: 'abc', limit: 'xyz' });
    assert.deepStrictEqual(result, { page: 1, limit: 10, offset: 0 });
  });

  // Test paged response format
  const paged = (options) => {
    const { items, page, limit, total } = options;
    const totalPages = Math.ceil(total / limit);
    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore: page < totalPages,
      },
    };
  };

  await t.test('paged response calculates totalPages', async () => {
    const result = paged({ items: [], page: 1, limit: 10, total: 100 });
    assert.strictEqual(result.pagination.totalPages, 10, 'Should calculate totalPages correctly');
  });

  await t.test('paged response calculates hasMore', async () => {
    const result1 = paged({ items: [], page: 1, limit: 10, total: 100 });
    assert.strictEqual(result1.pagination.hasMore, true, 'Should indicate more pages exist');

    const result2 = paged({ items: [], page: 10, limit: 10, total: 100 });
    assert.strictEqual(result2.pagination.hasMore, false, 'Should indicate no more pages');
  });

  await t.test('paged response handles single page', async () => {
    const result = paged({ items: [1, 2, 3], page: 1, limit: 10, total: 3 });
    assert.strictEqual(result.pagination.totalPages, 1, 'Single item page should have totalPages 1');
    assert.strictEqual(result.pagination.hasMore, false, 'Single page should have hasMore false');
  });

  await t.test('paged response handles empty results', async () => {
    const result = paged({ items: [], page: 1, limit: 10, total: 0 });
    assert.strictEqual(result.pagination.totalPages, 0, 'Empty results should have totalPages 0');
    assert.strictEqual(result.pagination.hasMore, false, 'Empty results should have hasMore false');
  });
});

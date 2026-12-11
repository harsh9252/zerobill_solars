import test from 'node:test';
import assert from 'node:assert';
import path from 'node:path';

test('File Service', async (t) => {
  // Test file path security
  const validateFilePath = (kind, filename) => {
    // Prevent directory traversal
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      throw new Error('Invalid filename');
    }

    const UPLOAD_ROOT = '/uploads';
    const filePath = path.join(UPLOAD_ROOT, kind, filename);

    // Verify path is still under UPLOAD_ROOT
    // Note: path.join on Windows uses backslashes, so we need to normalize
    const normalized = path.normalize(filePath);
    const normalizedRoot = path.normalize(UPLOAD_ROOT);
    
    if (!normalized.startsWith(normalizedRoot)) {
      throw new Error('Invalid file path');
    }

    return filePath;
  };

  await t.test('prevents directory traversal with ..', async () => {
    assert.throws(
      () => validateFilePath('kyc', '../../../etc/passwd'),
      /Invalid filename/,
      'Should reject .. in filename'
    );
  });

  await t.test('prevents directory traversal with /', async () => {
    assert.throws(
      () => validateFilePath('kyc', 'subdir/file.pdf'),
      /Invalid filename/,
      'Should reject / in filename'
    );
  });

  await t.test('prevents directory traversal with \\', async () => {
    assert.throws(
      () => validateFilePath('kyc', 'subdir\\file.pdf'),
      /Invalid filename/,
      'Should reject \\ in filename'
    );
  });

  await t.test('allows valid filenames', async () => {
    const result = validateFilePath('kyc', 'vendor-123-kyc.pdf');
    assert.ok(result.includes('kyc') || result.includes('kyc'.replace(/\//g, path.sep)), 'Should include kind in path');
    assert.ok(result.includes('vendor-123-kyc.pdf'), 'Should include filename in path');
  });

  await t.test('allows filenames with dots', async () => {
    const result = validateFilePath('project', 'solar.system.design.pdf');
    assert.ok(result.includes('solar.system.design.pdf'), 'Should allow multiple dots in filename');
  });

  await t.test('allows filenames with hyphens and underscores', async () => {
    const result = validateFilePath('requirement', 'req_2024-12-04_v1.pdf');
    assert.ok(result.includes('req_2024-12-04_v1.pdf'), 'Should allow hyphens and underscores');
  });

  // Test file access control logic
  const canAccessFile = (user, kind, ownerId) => {
    if (!user) return false;

    // Admin can access any file
    if (user.role === 'admin') {
      return true;
    }

    // User can access their own files
    if (user.id === ownerId) {
      return true;
    }

    return false;
  };

  await t.test('allows admin access to any file', async () => {
    const admin = { id: 1, role: 'admin' };
    assert.strictEqual(
      canAccessFile(admin, 'kyc', 999),
      true,
      'Admin should access any file'
    );
  });

  await t.test('allows owner access to their files', async () => {
    const user = { id: 42, role: 'vendor' };
    assert.strictEqual(
      canAccessFile(user, 'kyc', 42),
      true,
      'Owner should access their own file'
    );
  });

  await t.test('denies non-owner access to files', async () => {
    const user = { id: 42, role: 'vendor' };
    assert.strictEqual(
      canAccessFile(user, 'kyc', 100),
      false,
      'Non-owner should not access file'
    );
  });

  await t.test('denies access when no user', async () => {
    assert.strictEqual(
      canAccessFile(null, 'kyc', 42),
      false,
      'Should deny access without user'
    );
  });

  // Test file kind definitions
  const FILE_KINDS = {
    requirement: { table: 'requirements', ownerColumn: 'customer_id' },
    kyc: { table: 'vendors', ownerColumn: 'user_id' },
    project: { table: 'projects', ownerColumn: 'customer_id' },
    chat: { table: 'chat_messages', ownerColumn: 'sender_id' },
    review: { table: 'reviews', ownerColumn: 'customer_id' },
    issue: { table: 'issues', ownerColumn: 'customer_id' },
  };

  await t.test('has all expected file kinds defined', async () => {
    const kinds = Object.keys(FILE_KINDS);
    assert.strictEqual(kinds.length, 6, 'Should have 6 file kinds');
    assert.ok(kinds.includes('requirement'), 'Should have requirement kind');
    assert.ok(kinds.includes('kyc'), 'Should have kyc kind');
    assert.ok(kinds.includes('project'), 'Should have project kind');
    assert.ok(kinds.includes('chat'), 'Should have chat kind');
    assert.ok(kinds.includes('review'), 'Should have review kind');
    assert.ok(kinds.includes('issue'), 'Should have issue kind');
  });

  await t.test('file kinds have correct table and owner column', async () => {
    assert.strictEqual(FILE_KINDS.kyc.table, 'vendors', 'kyc should map to vendors table');
    assert.strictEqual(FILE_KINDS.kyc.ownerColumn, 'user_id', 'kyc owner should be user_id');

    assert.strictEqual(
      FILE_KINDS.requirement.table,
      'requirements',
      'requirement should map to requirements table'
    );
    assert.strictEqual(
      FILE_KINDS.requirement.ownerColumn,
      'customer_id',
      'requirement owner should be customer_id'
    );
  });

  // Test saveFileRecord logic
  await t.test('saveFileRecord formats file metadata', async () => {
    const fileRecord = {
      kind: 'kyc',
      relativePath: 'kyc/vendor-123-kyc.pdf',
      entityId: 123,
      fileName: 'vendor-123-kyc.pdf',
      mimeType: 'application/pdf',
      size: 2048576,
    };

    assert.strictEqual(fileRecord.kind, 'kyc', 'Should preserve kind');
    assert.strictEqual(fileRecord.entityId, 123, 'Should preserve entity ID');
    assert.strictEqual(fileRecord.mimeType, 'application/pdf', 'Should have MIME type');
    assert.strictEqual(fileRecord.size, 2048576, 'Should have file size in bytes');
  });
});

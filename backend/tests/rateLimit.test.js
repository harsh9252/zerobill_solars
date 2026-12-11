import test from 'node:test';
import assert from 'node:assert';

test('Rate Limit Middleware', async (t) => {
  // Test in-memory rate limiter logic
  const createRateLimiter = (windowMs = 60000, maxRequests = 10) => {
    const limiters = new Map();

    return (ip) => {
      const now = Date.now();

      if (!limiters.has(ip)) {
        limiters.set(ip, { count: 1, resetAt: now + windowMs });
        return { allowed: true, count: 1 };
      }

      const limiter = limiters.get(ip);
      if (now > limiter.resetAt) {
        limiter.count = 1;
        limiter.resetAt = now + windowMs;
        return { allowed: true, count: 1 };
      }

      limiter.count += 1;
      if (limiter.count > maxRequests) {
        return { allowed: false, count: limiter.count };
      }

      return { allowed: true, count: limiter.count };
    };
  };

  await t.test('allows first request from new IP', async () => {
    const limiter = createRateLimiter(60000, 10);
    const result = limiter('192.168.1.1');
    assert.strictEqual(result.allowed, true, 'First request should be allowed');
    assert.strictEqual(result.count, 1, 'Count should be 1');
  });

  await t.test('allows requests within limit', async () => {
    const limiter = createRateLimiter(60000, 10);
    const ip = '192.168.1.1';

    for (let i = 1; i <= 10; i++) {
      const result = limiter(ip);
      assert.strictEqual(result.allowed, true, `Request ${i} should be allowed`);
      assert.strictEqual(result.count, i, `Count should be ${i}`);
    }
  });

  await t.test('blocks requests exceeding limit', async () => {
    const limiter = createRateLimiter(60000, 10);
    const ip = '192.168.1.1';

    // Make 10 allowed requests
    for (let i = 0; i < 10; i++) {
      limiter(ip);
    }

    // 11th request should be blocked
    const result = limiter(ip);
    assert.strictEqual(result.allowed, false, '11th request should be blocked');
  });

  await t.test('independent rate limits per IP', async () => {
    const limiter = createRateLimiter(60000, 10);

    const result1 = limiter('192.168.1.1');
    const result2 = limiter('192.168.1.2');

    assert.strictEqual(result1.count, 1, 'First IP should have count 1');
    assert.strictEqual(result2.count, 1, 'Second IP should have count 1');
  });

  await t.test('allows requests after window expires', async () => {
    const timers = [];
    const originalSetTimeout = global.setTimeout;
    let now = 0;

    // Mock setTimeout and Date.now
    global.setTimeout = (cb, delay) => {
      timers.push({ cb, delay, executeAt: now + delay });
    };

    global.Date = class extends Date {
      constructor() {
        super();
      }
      static now() {
        return now;
      }
    };

    // Create limiter with small window for testing
    const limiter = createRateLimiter(1000, 2); // 1 second window, 2 max requests
    const ip = '192.168.1.1';

    // First 2 requests
    limiter(ip);
    const result2 = limiter(ip);
    assert.strictEqual(result2.allowed, true, 'Second request within window should be allowed');

    // Third request should be blocked
    const result3 = limiter(ip);
    assert.strictEqual(result3.allowed, false, 'Third request should be blocked');

    // Simulate window expiration
    now = now + 1500;

    // Request after window should be allowed
    const result4 = limiter(ip);
    assert.strictEqual(result4.allowed, true, 'Request after window expiration should be allowed');
    assert.strictEqual(result4.count, 1, 'Count should reset to 1');

    // Restore globals
    global.setTimeout = originalSetTimeout;
    global.Date = Date;
  });

  // Test OTP phone limiter logic
  const createPhoneLimiter = () => {
    const phoneLimiters = new Map();

    return {
      canResend: (phone, cooldownSeconds) => {
        const now = Date.now();
        if (!phoneLimiters.has(phone)) {
          phoneLimiters.set(phone, { resetAt: now + cooldownSeconds * 1000 });
          return { allowed: true, resendInSeconds: 0 };
        }

        const limiter = phoneLimiters.get(phone);
        if (now >= limiter.resetAt) {
          limiter.resetAt = now + cooldownSeconds * 1000;
          return { allowed: true, resendInSeconds: 0 };
        }

        const resendInSeconds = Math.ceil((limiter.resetAt - now) / 1000);
        return { allowed: false, resendInSeconds };
      },

      reset: (phone) => {
        phoneLimiters.delete(phone);
      },
    };
  };

  await t.test('OTP: allows first send', async () => {
    const limiter = createPhoneLimiter();
    const result = limiter.canResend('+919876543210', 60);
    assert.strictEqual(result.allowed, true, 'First OTP send should be allowed');
  });

  await t.test('OTP: blocks resend within cooldown', async () => {
    const limiter = createPhoneLimiter();
    limiter.canResend('+919876543210', 60);
    const result = limiter.canResend('+919876543210', 60);
    assert.strictEqual(result.allowed, false, 'Resend within cooldown should be blocked');
    assert.ok(result.resendInSeconds > 0, 'Should indicate resendInSeconds');
  });

  await t.test('OTP: independent cooldowns per phone', async () => {
    const limiter = createPhoneLimiter();
    limiter.canResend('+919876543210', 60);
    const result = limiter.canResend('+919999999999', 60);
    assert.strictEqual(result.allowed, true, 'Different phone should allow resend');
  });

  await t.test('OTP: reset cooldown', async () => {
    const limiter = createPhoneLimiter();
    limiter.canResend('+919876543210', 60);
    limiter.reset('+919876543210');
    const result = limiter.canResend('+919876543210', 60);
    assert.strictEqual(result.allowed, true, 'After reset, should allow resend');
  });
});

// In-memory rate limiter for OTP resend per IP and per phone
const phoneLimiters = new Map(); // { phone: { resetAt } }

export const rateLimit = (options = {}) => {
  const { windowMs = 60000, maxRequests = 60 } = options;
  const ipLimiters = new Map(); // { ip: { count, resetAt } } - isolated per limiter instance

  return (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress;
    const now = Date.now();

    // Rate limit by IP
    if (!ipLimiters.has(ip)) {
      ipLimiters.set(ip, { count: 1, resetAt: now + windowMs });
    } else {
      const limiter = ipLimiters.get(ip);
      if (now > limiter.resetAt) {
        limiter.count = 1;
        limiter.resetAt = now + windowMs;
      } else {
        limiter.count += 1;
        if (limiter.count > maxRequests) {
          return res.status(429).json({
            success: false,
            data: null,
            message: 'Too many requests. Please try again later.',
            errors: null,
          });
        }
      }
    }

    next();
  };
};

/** Check if phone can resend OTP (cooldown in seconds) */
export const canResendOtp = (phone, cooldownSeconds) => {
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
};

/** Reset cooldown for a phone (e.g., after successful verification) */
export const resetPhoneCooldown = (phone) => {
  phoneLimiters.delete(phone);
};

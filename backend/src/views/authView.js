/**
 * API Views / Presenters
 * Standardizes API responses across all controllers.
 */

export class AuthView {
  static success(res, message, data = null, statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      message,
      data
    });
  }

  static error(res, message, errors = null, statusCode = 400) {
    return res.status(statusCode).json({
      success: false,
      message,
      ...(errors && { errors })
    });
  }

  static authSuccess(res, message, user, token, statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      message,
      data: {
        token,
        user: {
          id: user.id,
          phone_number: user.phone_number,
          email: user.email,
          role: user.role,
          profile_type: user.profile_type,
          full_name: user.full_name || null,
          company_name: user.company_name || null,
          avatar_url: user.avatar_url || null,
          created_at: user.created_at
        }
      }
    });
  }
}

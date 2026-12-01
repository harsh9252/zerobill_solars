import { verifyToken } from '../utils/authHelper.js';
import UserModel from '../models/userModel.js';
import { AuthView } from '../views/authView.js';

export const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ') 
      ? authHeader.split(' ')[1] 
      : null;

    if (!token) {
      return AuthView.error(res, 'Access denied. No authentication token provided.', null, 401);
    }

    const decoded = verifyToken(token);
    const user = await UserModel.findById(decoded.id);

    if (!user) {
      return AuthView.error(res, 'User session invalid or user no longer exists.', null, 401);
    }

    if (user.status !== 'active') {
      return AuthView.error(res, 'User account is inactive or suspended.', null, 403);
    }

    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    return AuthView.error(res, 'Invalid or expired authentication token.', error.message, 401);
  }
};

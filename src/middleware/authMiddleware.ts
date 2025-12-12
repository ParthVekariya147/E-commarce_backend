import { type Request, type Response, type NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import User from '../models/User.js';
export interface AuthRequest extends Request {
  user?: any;
}

// 1. Protect (Token Check) - આ સેમ રહેશે
export const protect = async (req: AuthRequest, res: Response, next: NextFunction) => {
  let token: string | undefined;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];

      // verify token (will throw if invalid/expired)
      const decoded: any = jwt.verify(token, process.env.JWT_SECRET as string);

      // fetch correct model by role stored in token (admin/user)
      let dbUser: any = null;
      if (decoded.role === 'admin') {
        dbUser = await Admin.findById(decoded.id).select('-password');
      } else {
        dbUser = await User.findById(decoded.id).select('-password');
      }

      if (!dbUser) {
        return res.status(401).json({ message: 'User not found.' });
      }

      // Invalidate token if password was changed after token was issued
      // decoded.iat is in seconds (number). Ensure it's available.
      if (dbUser.passwordChangedAt) {
        const changedTimestamp = Math.floor(new Date(dbUser.passwordChangedAt).getTime() / 1000);
        if (typeof decoded.iat === 'number' && decoded.iat < changedTimestamp) {
          return res.status(401).json({ message: 'Password recently changed. Please log in again.' });
        }
      }

      // attach user to request and continue
      req.user = dbUser;
      return next();
    } catch (error: any) {
      // Token verification failed or DB error
      return res.status(401).json({ message: 'Not authorized, token failed.' });
    }
  }

  // no token provided
  return res.status(401).json({ message: 'Not authorized, no token.' });
};

// 2. Admin Guard (ફક્ત Admin માટે)
export const admin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.user && req.user.role === 'admin') {
    next(); // આગળ વધો
  } else {
    res.status(403).json({ message: 'Access Denied: You are NOT an Admin!' });
  }
};

// 3. User Guard (ફક્ત User માટે) - NEW CODE
export const userOnly = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.user && req.user.role === 'user') {
    next(); // આગળ વધો
  } else {
    res.status(403).json({ message: 'Access Denied: Admins cannot use User features!' });
  }
};
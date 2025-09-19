import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { JWTPayload, RequestWithUser } from '../types';

export const authenticateToken = (req: RequestWithUser, res: Response, next: NextFunction) => {
  console.log('JWT Middleware called for:', req.path);
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Access token is required',
      statusCode: 401,
      timestamp: new Date().toISOString(),
    });
  }

  try {
    console.log('JWT Secret used for verification:', config.jwt.accessSecret);
    console.log('Token being verified:', token);
    const decoded = jwt.verify(token, config.jwt.accessSecret) as JWTPayload;
    console.log('Token decoded successfully:', decoded);
    
    if (decoded.type !== 'access') {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid token type',
        statusCode: 401,
        timestamp: new Date().toISOString(),
      });
    }

    req.user = {
      id: decoded.userId,
      email: decoded.email,
    };
    
    return next();
  } catch (error) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid or expired token',
      statusCode: 401,
      timestamp: new Date().toISOString(),
    });
  }
};

export const generateTokens = (userId: number, email: string) => {
  const accessToken = jwt.sign(
    { userId, email, type: 'access' },
    config.jwt.accessSecret,
    { expiresIn: config.jwt.accessExpiresIn }
  );

  const refreshToken = jwt.sign(
    { userId, email, type: 'refresh' },
    config.jwt.refreshSecret,
    { expiresIn: config.jwt.refreshExpiresIn }
  );

  return { accessToken, refreshToken };
};

export const verifyRefreshToken = (token: string): JWTPayload => {
  const decoded = jwt.verify(token, config.jwt.refreshSecret) as JWTPayload;
  
  if (decoded.type !== 'refresh') {
    throw new Error('Invalid token type');
  }
  
  return decoded;
};

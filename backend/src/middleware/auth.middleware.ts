import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { UserRole } from '@happy-farm/shared';
import { env } from '../config/env.js';
import { UserModel } from '../modules/auth/user.model.js';
import { AppError } from './error.middleware.js';

export interface AuthenticatedActor {
  userId: string;
  username: string;
  fullName: string;
  role: UserRole;
  assignedBarnIds: string[];
}

declare global {
  namespace Express {
    interface Request {
      actor?: AuthenticatedActor;
    }
  }
}

interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  username: string;
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'กรุณาเข้าสู่ระบบก่อนทำรายการ', 'UNAUTHORIZED');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new AppError(401, 'ไม่พบ Token ยืนยันตัวตน', 'UNAUTHORIZED');
    }

    let payload: AccessTokenPayload;
    try {
      payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
    } catch {
      throw new AppError(401, 'เซสชันหมดอายุหรือไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่', 'TOKEN_INVALID');
    }

    const user = await UserModel.findById(payload.sub).lean();
    if (!user || !user.isActive) {
      throw new AppError(401, 'บัญชีผู้ใช้งานถูกปิดใช้งานหรือไม่พบในระบบ', 'ACCOUNT_INACTIVE');
    }

    req.actor = {
      userId: user._id.toString(),
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      assignedBarnIds: user.assignedBarnIds || [],
    };

    next();
  } catch (err) {
    next(err);
  }
}

export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.actor) {
      next(new AppError(401, 'กรุณาเข้าสู่ระบบก่อนทำรายการ', 'UNAUTHORIZED'));
      return;
    }
    if (!allowedRoles.includes(req.actor.role)) {
      next(
        new AppError(
          403,
          'คุณไม่มีสิทธิ์เข้าถึงฟังก์ชันนี้ กรุณาติดต่อเจ้าของฟาร์ม',
          'FORBIDDEN'
        )
      );
      return;
    }
    next();
  };
}


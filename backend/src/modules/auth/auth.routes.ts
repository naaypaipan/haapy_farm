import { Router, type Response } from 'express';
import {
  changePasswordSchema,
  createUserSchema,
  loginSchema,
  resetPasswordSchema,
  updateUserSchema,
} from '@happy-farm/shared';
import { env } from '../../config/env.js';
import { requireAuth, requireRoles } from '../../middleware/auth.middleware.js';
import {
  changeOwnPassword,
  createUserByOwner,
  getUserById,
  listUsers,
  loginWithCredentials,
  logoutSession,
  refreshSession,
  resetUserPasswordByOwner,
  updateUserByOwner,
} from './auth.service.js';

const REFRESH_COOKIE_NAME = 'hf_refresh_token';

function setRefreshCookie(res: Response, token: string, expiresAt: Date): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    expires: expiresAt,
    path: '/api/auth',
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth',
  });
}

export const authRouter = Router();

authRouter.post('/login', async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const result = await loginWithCredentials(input, {
      userAgent: req.get('user-agent'),
      ipAddress: req.ip,
    });
    setRefreshCookie(res, result.rawRefreshToken, result.expiresAt);
    res.json({
      success: true,
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/refresh', async (req, res, next) => {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const result = await refreshSession(rawRefreshToken, {
      userAgent: req.get('user-agent'),
      ipAddress: req.ip,
    });
    setRefreshCookie(res, result.rawRefreshToken, result.expiresAt);
    res.json({
      success: true,
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
    });
  } catch (err) {
    clearRefreshCookie(res);
    next(err);
  }
});

authRouter.post('/logout', async (req, res, next) => {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    await logoutSession(rawRefreshToken, req.actor);
    clearRefreshCookie(res);
    res.json({ success: true, data: { loggedOut: true } });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await getUserById(req.actor!.userId);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const input = changePasswordSchema.parse(req.body);
    await changeOwnPassword(
      req.actor!.userId,
      input.currentPassword,
      input.newPassword,
      req.actor!
    );
    clearRefreshCookie(res);
    res.json({
      success: true,
      data: { message: 'เปลี่ยนรหัสผ่านสำเร็จ กรุณาเข้าสู่ระบบใหม่อีกครั้ง' },
    });
  } catch (err) {
    next(err);
  }
});

export const usersRouter = Router();

usersRouter.get('/', requireAuth, requireRoles('OWNER', 'MANAGER'), async (_req, res, next) => {
  try {
    const users = await listUsers();
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
});

usersRouter.post('/', requireAuth, requireRoles('OWNER'), async (req, res, next) => {
  try {
    const input = createUserSchema.parse(req.body);
    const created = await createUserByOwner(input, req.actor!);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

usersRouter.patch('/:id', requireAuth, requireRoles('OWNER'), async (req, res, next) => {
  try {
    const input = updateUserSchema.parse(req.body);
    const updated = await updateUserByOwner(String(req.params.id), input, req.actor!);
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

usersRouter.post(
  '/:id/reset-password',
  requireAuth,
  requireRoles('OWNER'),
  async (req, res, next) => {
    try {
      const input = resetPasswordSchema.parse(req.body);
      await resetUserPasswordByOwner(String(req.params.id), input.newPassword, req.actor!);
      res.json({ success: true, data: { message: 'รีเซ็ตรหัสผ่านเรียบร้อยแล้ว' } });
    } catch (err) {
      next(err);
    }
  }
);


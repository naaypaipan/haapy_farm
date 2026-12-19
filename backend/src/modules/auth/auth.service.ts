import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type {
  AuthUserDTO,
  CreateUserInput,
  LoginInput,
  UpdateUserInput,
} from '@happy-farm/shared';
import { env } from '../../config/env.js';
import { AppError } from '../../middleware/error.middleware.js';
import type { AuthenticatedActor } from '../../middleware/auth.middleware.js';
import { recordAuditLog } from '../audit/audit.service.js';
import { UserModel, type UserDocument } from './user.model.js';
import { RefreshTokenModel } from './refresh-token.model.js';

const BCRYPT_ROUNDS = 10;

export function toAuthUserDTO(user: UserDocument): AuthUserDTO {
  return {
    id: user._id.toString(),
    username: user.username,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    assignedBarnIds: user.assignedBarnIds || [],
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
  };
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function signAccessToken(user: UserDocument): string {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      username: user.username,
    },
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
    }
  );
}

async function issueRefreshToken(
  user: UserDocument,
  meta?: { userAgent?: string; ipAddress?: string }
): Promise<{ rawRefreshToken: string; expiresAt: Date }> {
  const rawRefreshToken = crypto.randomBytes(48).toString('hex');
  const tokenHash = hashToken(rawRefreshToken);
  const expiresAt = new Date(
    Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000
  );

  await RefreshTokenModel.create({
    userId: user._id,
    tokenHash,
    expiresAt,
    userAgent: meta?.userAgent,
    ipAddress: meta?.ipAddress,
  });

  return { rawRefreshToken, expiresAt };
}

export async function ensureDefaultOwnerSeed(): Promise<{ created: boolean; username: string }> {
  const existingCount = await UserModel.countDocuments();
  if (existingCount > 0) {
    return { created: false, username: env.DEFAULT_OWNER_USERNAME };
  }

  const passwordHash = await bcrypt.hash(env.DEFAULT_OWNER_PASSWORD, BCRYPT_ROUNDS);
  const owner = await UserModel.create({
    username: env.DEFAULT_OWNER_USERNAME.toLowerCase(),
    fullName: env.DEFAULT_OWNER_NAME,
    email: env.DEFAULT_OWNER_EMAIL.toLowerCase(),
    passwordHash,
    role: 'OWNER',
    assignedBarnIds: [],
    isActive: true,
  });

  await recordAuditLog({
    userId: owner._id.toString(),
    actorName: owner.fullName,
    actorRole: owner.role,
    action: 'SYSTEM_SEED_OWNER',
    entityType: 'USER',
    entityId: owner._id.toString(),
    summary: `สร้างบัญชีเจ้าของฟาร์มเริ่มต้น (${owner.username})`,
  });

  return { created: true, username: owner.username };
}

export async function loginWithCredentials(
  input: LoginInput,
  meta?: { userAgent?: string; ipAddress?: string }
): Promise<{ accessToken: string; rawRefreshToken: string; expiresAt: Date; user: AuthUserDTO }> {
  const normalized = input.identifier.trim().toLowerCase();

  const user = await UserModel.findOne({
    $or: [
      { username: normalized },
      { email: normalized },
      { phone: input.identifier.trim() },
    ],
  });

  if (!user) {
    throw new AppError(401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new AppError(403, 'บัญชีนี้ถูกปิดการใช้งาน กรุณาติดต่อเจ้าของฟาร์ม', 'ACCOUNT_DISABLED');
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError(401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 'INVALID_CREDENTIALS');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const accessToken = signAccessToken(user);
  const { rawRefreshToken, expiresAt } = await issueRefreshToken(user, meta);

  await recordAuditLog({
    userId: user._id.toString(),
    actorName: user.fullName,
    actorRole: user.role,
    action: 'AUTH_LOGIN',
    entityType: 'USER',
    entityId: user._id.toString(),
    summary: `${user.fullName} เข้าสู่ระบบ`,
  });

  return {
    accessToken,
    rawRefreshToken,
    expiresAt,
    user: toAuthUserDTO(user),
  };
}

export async function refreshSession(
  rawRefreshToken: string | undefined,
  meta?: { userAgent?: string; ipAddress?: string }
): Promise<{ accessToken: string; rawRefreshToken: string; expiresAt: Date; user: AuthUserDTO }> {
  if (!rawRefreshToken) {
    throw new AppError(401, 'ไม่พบ Refresh Token กรุณาเข้าสู่ระบบใหม่', 'REFRESH_MISSING');
  }

  const tokenHash = hashToken(rawRefreshToken);
  const storedToken = await RefreshTokenModel.findOne({ tokenHash });

  if (!storedToken || storedToken.revokedAt || storedToken.expiresAt.getTime() < Date.now()) {
    throw new AppError(401, 'เซสชันหมดอายุแล้ว กรุณาเข้าสู่ระบบใหม่', 'REFRESH_INVALID');
  }

  const user = await UserModel.findById(storedToken.userId);
  if (!user || !user.isActive) {
    throw new AppError(401, 'บัญชีผู้ใช้งานถูกปิดใช้งานหรือไม่พบในระบบ', 'ACCOUNT_INACTIVE');
  }

  // Rotate refresh token
  storedToken.revokedAt = new Date();
  await storedToken.save();

  const accessToken = signAccessToken(user);
  const nextRefresh = await issueRefreshToken(user, meta);

  return {
    accessToken,
    rawRefreshToken: nextRefresh.rawRefreshToken,
    expiresAt: nextRefresh.expiresAt,
    user: toAuthUserDTO(user),
  };
}

export async function logoutSession(
  rawRefreshToken: string | undefined,
  actor?: AuthenticatedActor
): Promise<void> {
  if (rawRefreshToken) {
    const tokenHash = hashToken(rawRefreshToken);
    await RefreshTokenModel.updateOne(
      { tokenHash, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }

  if (actor) {
    await recordAuditLog({
      userId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.role,
      action: 'AUTH_LOGOUT',
      entityType: 'USER',
      entityId: actor.userId,
      summary: `${actor.fullName} ออกจากระบบ`,
    });
  }
}

export async function getUserById(userId: string): Promise<AuthUserDTO> {
  const user = await UserModel.findById(userId);
  if (!user) {
    throw new AppError(404, 'ไม่พบข้อมูลผู้ใช้งาน', 'USER_NOT_FOUND');
  }
  return toAuthUserDTO(user);
}

export async function listUsers(): Promise<AuthUserDTO[]> {
  const users = await UserModel.find().sort({ createdAt: -1 });
  return users.map(toAuthUserDTO);
}

export async function createUserByOwner(
  input: CreateUserInput,
  actor: AuthenticatedActor
): Promise<AuthUserDTO> {
  const normalizedUsername = input.username.trim().toLowerCase();
  const normalizedEmail = input.email?.trim() ? input.email.trim().toLowerCase() : undefined;

  const existing = await UserModel.findOne({
    $or: [
      { username: normalizedUsername },
      ...(normalizedEmail ? [{ email: normalizedEmail }] : []),
    ],
  });
  if (existing) {
    throw new AppError(409, 'ชื่อผู้ใช้หรืออีเมลนี้มีอยู่ในระบบแล้ว', 'USER_EXISTS');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const created = await UserModel.create({
    username: normalizedUsername,
    fullName: input.fullName.trim(),
    email: normalizedEmail,
    phone: input.phone?.trim() || undefined,
    passwordHash,
    role: input.role,
    assignedBarnIds: input.assignedBarnIds || [],
    isActive: true,
  });

  await recordAuditLog({
    userId: actor.userId,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'USER_CREATE',
    entityType: 'USER',
    entityId: created._id.toString(),
    summary: `เพิ่มผู้ใช้งาน ${created.fullName} (${created.username}) สิทธิ์ ${created.role}`,
    metadata: { role: created.role },
  });

  return toAuthUserDTO(created);
}

export async function updateUserByOwner(
  targetUserId: string,
  input: UpdateUserInput,
  actor: AuthenticatedActor
): Promise<AuthUserDTO> {
  const user = await UserModel.findById(targetUserId);
  if (!user) {
    throw new AppError(404, 'ไม่พบผู้ใช้งานที่ต้องการแก้ไข', 'USER_NOT_FOUND');
  }

  if (targetUserId === actor.userId && input.isActive === false) {
    throw new AppError(400, 'ไม่สามารถปิดการใช้งานบัญชีของตนเองได้', 'CANNOT_DISABLE_SELF');
  }

  if (targetUserId === actor.userId && input.role && input.role !== 'OWNER') {
    throw new AppError(400, 'ไม่สามารถลดสิทธิ์บัญชีเจ้าของฟาร์มของตนเองได้', 'CANNOT_DEMOTE_SELF');
  }

  if (input.fullName !== undefined) user.fullName = input.fullName.trim();
  if (input.email !== undefined) {
    user.email = input.email.trim() ? input.email.trim().toLowerCase() : undefined;
  }
  if (input.phone !== undefined) {
    user.phone = input.phone.trim() || undefined;
  }
  if (input.role !== undefined) user.role = input.role;
  if (input.assignedBarnIds !== undefined) user.assignedBarnIds = input.assignedBarnIds;
  if (input.isActive !== undefined) {
    user.isActive = input.isActive;
    if (!input.isActive) {
      await RefreshTokenModel.updateMany(
        { userId: user._id, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    }
  }

  await user.save();

  await recordAuditLog({
    userId: actor.userId,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'USER_UPDATE',
    entityType: 'USER',
    entityId: user._id.toString(),
    summary: `อัปเดตข้อมูลผู้ใช้งาน ${user.fullName} (${user.username})`,
    metadata: { role: user.role, isActive: user.isActive },
  });

  return toAuthUserDTO(user);
}

export async function changeOwnPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
  actor: AuthenticatedActor
): Promise<void> {
  const user = await UserModel.findById(userId);
  if (!user) {
    throw new AppError(404, 'ไม่พบข้อมูลผู้ใช้งาน', 'USER_NOT_FOUND');
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new AppError(400, 'รหัสผ่านเดิมไม่ถูกต้อง', 'WRONG_CURRENT_PASSWORD');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();

  await RefreshTokenModel.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  await recordAuditLog({
    userId: actor.userId,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'AUTH_CHANGE_PASSWORD',
    entityType: 'USER',
    entityId: user._id.toString(),
    summary: `${user.fullName} เปลี่ยนรหัสผ่านของตนเอง`,
  });
}

export async function resetUserPasswordByOwner(
  targetUserId: string,
  newPassword: string,
  actor: AuthenticatedActor
): Promise<void> {
  const user = await UserModel.findById(targetUserId);
  if (!user) {
    throw new AppError(404, 'ไม่พบผู้ใช้งาน', 'USER_NOT_FOUND');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();

  await RefreshTokenModel.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  await recordAuditLog({
    userId: actor.userId,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: 'USER_RESET_PASSWORD',
    entityType: 'USER',
    entityId: user._id.toString(),
    summary: `เจ้าของฟาร์มรีเซ็ตรหัสผ่านให้ ${user.fullName} (${user.username})`,
  });
}


export const USER_ROLES = ['OWNER', 'MANAGER', 'STAFF'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_LABELS_TH: Record<UserRole, string> = {
  OWNER: 'เจ้าของฟาร์ม',
  MANAGER: 'ผู้จัดการฟาร์ม',
  STAFF: 'พนักงานหน้าคอก',
};

export interface AuthUserDTO {
  id: string;
  username: string;
  fullName: string;
  email?: string;
  phone?: string;
  role: UserRole;
  assignedBarnIds: string[];
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
}

export interface AuthSessionResponse {
  accessToken: string;
  user: AuthUserDTO;
}

export interface AuditLogDTO {
  id: string;
  userId?: string | null;
  actorName: string;
  actorRole?: UserRole | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}


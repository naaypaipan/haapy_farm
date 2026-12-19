'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Plus,
  RefreshCw,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import {
  ROLE_LABELS_TH,
  USER_ROLES,
  type AuthUserDTO,
  type UserRole,
} from '@happy-farm/shared';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/context/AuthContext';
import { ApiError, apiRequest } from '@/lib/api';

const ROLE_PILL: Record<UserRole, string> = {
  OWNER: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  MANAGER: 'bg-sky-50 text-sky-700 border-sky-200',
  STAFF: 'bg-amber-50 text-amber-700 border-amber-200',
};

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const isOwner = currentUser?.role === 'OWNER';

  const [users, setUsers] = useState<AuthUserDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Create user modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState({
    username: '',
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'STAFF' as UserRole,
  });
  const [saving, setSaving] = useState(false);

  // Reset password modal state
  const [resetTarget, setResetTarget] = useState<AuthUserDTO | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<AuthUserDTO[]>('/api/users');
      setUsers(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'โหลดรายชื่อผู้ใช้งานไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      await apiRequest<AuthUserDTO>('/api/users', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setShowCreateModal(false);
      setForm({
        username: '',
        fullName: '',
        email: '',
        phone: '',
        password: '',
        role: 'STAFF',
      });
      setNotice('สร้างบัญชีผู้ใช้งานเรียบร้อยแล้ว');
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'ไม่สามารถสร้างผู้ใช้งานได้');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (target: AuthUserDTO) => {
    setError(null);
    setNotice(null);
    try {
      await apiRequest<AuthUserDTO>(`/api/users/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !target.isActive }),
      });
      setNotice(
        `${target.isActive ? 'ปิดการใช้งาน' : 'เปิดการใช้งาน'}บัญชี ${target.fullName} แล้ว`
      );
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'อัปเดตสถานะไม่สำเร็จ');
    }
  };

  const handleRoleChange = async (target: AuthUserDTO, nextRole: UserRole) => {
    setError(null);
    setNotice(null);
    try {
      await apiRequest<AuthUserDTO>(`/api/users/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      setNotice(`เปลี่ยนสิทธิ์ของ ${target.fullName} เป็น ${ROLE_LABELS_TH[nextRole]} แล้ว`);
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'ไม่สามารถเปลี่ยนสิทธิ์ได้');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      await apiRequest(`/api/users/${resetTarget.id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ newPassword }),
      });
      setNotice(`รีเซ็ตรหัสผ่านให้ ${resetTarget.fullName} เรียบร้อยแล้ว`);
      setResetTarget(null);
      setNewPassword('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'รีเซ็ตรหัสผ่านไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="จัดการผู้ใช้งานและสิทธิ์"
      subtitle="ควบคุมการเข้าถึงระบบสำหรับเจ้าของฟาร์ม ผู้จัดการ และพนักงานหน้าคอก"
      allowedRoles={['OWNER', 'MANAGER']}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadUsers()}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            รีเฟรช
          </button>
          <span className="text-sm text-slate-500">ทั้งหมด {users.length} บัญชี</span>
        </div>

        {isOwner && (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            <Plus className="h-4.5 w-4.5" />
            เพิ่มผู้ใช้งานใหม่
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {notice}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-5 py-3.5">ชื่อ-นามสกุล / บัญชี</th>
                <th className="px-5 py-3.5">ติดต่อ</th>
                <th className="px-5 py-3.5">บทบาท (Role)</th>
                <th className="px-5 py-3.5">สถานะ</th>
                {isOwner && <th className="px-5 py-3.5 text-right">จัดการ</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={isOwner ? 5 : 4} className="px-5 py-10 text-center text-slate-500">
                    กำลังโหลดรายชื่อผู้ใช้งาน...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={isOwner ? 5 : 4} className="px-5 py-10 text-center text-slate-500">
                    ยังไม่มีข้อมูลผู้ใช้งาน
                  </td>
                </tr>
              ) : (
                users.map((item) => {
                  const isSelf = item.id === currentUser?.id;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {item.fullName}
                          {isSelf && (
                            <span className="ml-2 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">
                              คุณ
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">@{item.username}</p>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600">
                        <p>{item.phone || '—'}</p>
                        <p className="text-slate-400">{item.email || ''}</p>
                      </td>
                      <td className="px-5 py-4">
                        {isOwner && !isSelf ? (
                          <select
                            value={item.role}
                            onChange={(e) => void handleRoleChange(item, e.target.value as UserRole)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500"
                          >
                            {USER_ROLES.map((role) => (
                              <option key={role} value={role}>
                                {ROLE_LABELS_TH[role]}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${ROLE_PILL[item.role]}`}
                          >
                            {ROLE_LABELS_TH[item.role]}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                            item.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              item.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {item.isActive ? 'ใช้งานปกติ' : 'ปิดใช้งาน'}
                        </span>
                      </td>
                      {isOwner && (
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setResetTarget(item);
                                setNewPassword('');
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <KeyRound className="h-3.5 w-3.5 text-amber-600" />
                              รีเซ็ตรหัส
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() => void handleToggleActive(item)}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                                  item.isActive
                                    ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                    : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                {item.isActive ? (
                                  <>
                                    <UserX className="h-3.5 w-3.5" />
                                    ปิดบัญชี
                                  </>
                                ) : (
                                  <>
                                    <UserCheck className="h-3.5 w-3.5" />
                                    เปิดบัญชี
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create User Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">เพิ่มบัญชีผู้ใช้งานใหม่</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    ชื่อผู้ใช้ (Username) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="เช่น staff01"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    บทบาท (Role) *
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                  >
                    {USER_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {ROLE_LABELS_TH[role]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  ชื่อ-นามสกุล *
                </label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="เช่น นายสมชาย ใจดี"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    เบอร์โทรศัพท์
                  </label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="08x-xxx-xxxx"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    อีเมล (ไม่บังคับ)
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="name@farm.com"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  รหัสผ่านเริ่มต้น (อย่างน้อย 6 ตัวอักษร) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="กำหนดรหัสผ่านเริ่มต้น"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-11 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {saving ? 'กำลังบันทึก...' : 'สร้างบัญชี'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                รีเซ็ตรหัสผ่าน: {resetTarget.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                >
                  {saving ? 'กำลังบันทึก...' : 'ยืนยันรีเซ็ต'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}


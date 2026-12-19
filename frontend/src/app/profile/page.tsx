'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, KeyRound, ShieldCheck, UserCircle2 } from 'lucide-react';
import { ROLE_LABELS_TH } from '@happy-farm/shared';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/context/AuthContext';
import { ApiError, apiRequest } from '@/lib/api';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword !== confirmPassword) {
      setError('รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }

    setSaving(true);
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setSuccess('เปลี่ยนรหัสผ่านเรียบร้อยแล้ว กำลังพาไปหน้าเข้าสู่ระบบใหม่...');
      setTimeout(async () => {
        await logout();
        router.replace('/login');
      }, 1500);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'ไม่สามารถเปลี่ยนรหัสผ่านได้');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="บัญชีของฉันและความปลอดภัย"
      subtitle="ตรวจสอบข้อมูลบัญชี บทบาท และเปลี่ยนรหัสผ่านส่วนตัว"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Account Info */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <UserCircle2 className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">{user?.fullName}</h2>
              <p className="text-xs text-slate-500">@{user?.username}</p>
            </div>
          </div>

          <dl className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">บทบาทในระบบ</dt>
              <dd className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                {user ? ROLE_LABELS_TH[user.role] : ''}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">อีเมล</dt>
              <dd className="font-medium text-slate-800">{user?.email || '—'}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">เบอร์โทรศัพท์</dt>
              <dd className="font-medium text-slate-800">{user?.phone || '—'}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">เข้าสู่ระบบล่าสุด</dt>
              <dd className="font-medium text-slate-800 tabular-nums">
                {user?.lastLoginAt
                  ? new Date(user.lastLoginAt).toLocaleString('th-TH', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })
                  : '—'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Change Password */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">เปลี่ยนรหัสผ่าน</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            หลังเปลี่ยนรหัสผ่าน ระบบจะออกจากเซสชันอื่นทั้งหมดเพื่อความปลอดภัย
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              {success}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                รหัสผ่านเดิม
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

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

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                ยืนยันรหัสผ่านใหม่
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="h-11 w-full rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? 'กำลังอัปเดต...' : 'บันทึกรหัสผ่านใหม่'}
            </button>
          </form>
        </section>
      </div>
    </AppShell>
  );
}


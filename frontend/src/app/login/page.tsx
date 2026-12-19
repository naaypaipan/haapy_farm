'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Activity, Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';

export default function LoginPage() {
  const { user, isLoading, login } = useAuth();
  const router = useRouter();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && user) {
      router.replace('/');
    }
  }, [isLoading, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      await login({ identifier, password });
      router.replace('/');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('ไม่สามารถเข้าสู่ระบบได้ กรุณาตรวจสอบการเชื่อมต่อ API');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-[#f2fbf5] via-[#f7faf8] to-[#eef6fb] px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        {/* Brand Header */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
            <Activity className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Happy Farm</h1>
          <p className="mt-1 text-sm text-slate-600">
            ระบบบริหารจัดการฟาร์มหมูขุนแบบครบวงจร
          </p>
        </div>

        {/* Bright Card */}
        <div className="rounded-3xl border border-slate-200/90 bg-white p-7 shadow-lg shadow-slate-200/50 sm:p-8">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-slate-900">เข้าสู่ระบบ</h2>
            <p className="mt-1 text-xs text-slate-500">
              รองรับทั้งเจ้าของฟาร์ม ผู้จัดการ และพนักงานหน้าคอก
            </p>
          </div>

          {errorMessage && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="identifier"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                ชื่อผู้ใช้ อีเมล หรือเบอร์โทรศัพท์
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                <input
                  id="identifier"
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="เช่น owner หรือ 089-xxx-xxxx"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/50 pr-4 pl-10 text-sm text-slate-900 outline-none transition-all focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-100"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                รหัสผ่าน
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่านอย่างน้อย 6 ตัวอักษร"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/50 pr-11 pl-10 text-sm text-slate-900 outline-none transition-all focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}
            </button>
          </form>

          {/* Default Owner Hint for First-Time Setup */}
          <div className="mt-6 rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-4">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-600" />
              <div className="text-xs leading-relaxed text-emerald-900">
                <p className="font-semibold">บัญชีเริ่มต้นสำหรับเจ้าของฟาร์ม (First-Time Setup)</p>
                <p className="mt-1 text-emerald-800">
                  ชื่อผู้ใช้: <code className="rounded bg-white px-1.5 py-0.5 font-semibold">owner</code>{' '}
                  | รหัสผ่าน: <code className="rounded bg-white px-1.5 py-0.5 font-semibold">password123</code>
                </p>
                <p className="mt-1 text-[11px] text-emerald-700">
                  แนะนำให้เปลี่ยนรหัสผ่านทันทีในเมนู “บัญชีของฉัน” หลังเข้าใช้งานครั้งแรก
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Happy Farm PWA • ออกแบบธีมสีสว่างเพื่อความคมชัดทั้งหน้าคอกและออฟฟิศ
        </p>
      </div>
    </div>
  );
}


'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Landmark,
  Package,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { ROLE_LABELS_TH, type AuthUserDTO } from '@happy-farm/shared';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';

interface HealthPayload {
  status: string;
  databaseMode: string | null;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [userCount, setUserCount] = useState<number | null>(null);
  const [dbMode, setDbMode] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<HealthPayload>('/api/health', { skipAuthRefresh: true })
      .then((res) => setDbMode(res.databaseMode))
      .catch(() => {});

    if (user && (user.role === 'OWNER' || user.role === 'MANAGER')) {
      apiRequest<AuthUserDTO[]>('/api/users')
        .then((users) => setUserCount(users.length))
        .catch(() => {});
    }
  }, [user]);

  return (
    <AppShell
      title="ภาพรวมฟาร์ม (Dashboard)"
      subtitle="ศูนย์ควบคุมฟาร์มหมูขุนแบบเรียลไทม์ — ธีมสีสว่างอ่านง่ายหน้าคอก"
    >
      {/* Welcome Banner */}
      <section className="mb-6 rounded-3xl border border-emerald-200/80 bg-gradient-to-r from-white via-emerald-50/40 to-sky-50/40 p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Phase 1 พร้อมใช้งาน — Authentication & RBAC ทำงานสมบูรณ์
            </div>
            <h2 className="mt-3 text-xl font-bold text-slate-900 sm:text-2xl">
              สวัสดีครับ, {user?.fullName}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              บทบาทปัจจุบัน: <strong className="text-slate-900">{user ? ROLE_LABELS_TH[user.role] : ''}</strong>
              {dbMode && (
                <span className="ml-2 inline-flex items-center rounded-md bg-white px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
                  DB: {dbMode === 'memory' ? 'In-Memory Dev MongoDB' : 'MongoDB'}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {user?.role === 'OWNER' && (
              <Link
                href="/users"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
              >
                <Users className="h-4 w-4" />
                จัดการทีมงาน/สิทธิ์
              </Link>
            )}
            <Link
              href="/profile"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              ความปลอดภัยบัญชี
            </Link>
          </div>
        </div>
      </section>

      {/* Top KPI Cards */}
      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500">
              สุกรขุนคงเหลือทั้งหมด
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Building2 className="h-4.5 w-4.5" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">0 ตัว</p>
          <p className="mt-1 text-xs text-slate-500">รอสร้างเล้า-คอก และลงรุ่นใน Phase 2</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500">
              FCR / ADG เฉลี่ยรุ่นปัจจุบัน
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <TrendingUp className="h-4.5 w-4.5" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">— / —</p>
          <p className="mt-1 text-xs text-slate-500">สูตรคำนวณกลางพร้อมใช้งานแล้ว</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500">
              กองทุนกันสำรองค่างวดธนาคาร
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Landmark className="h-4.5 w-4.5" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">฿0.00</p>
          <p className="mt-1 text-xs text-slate-500">หักอัตโนมัติหลังปิดยอดขายใน Phase 4</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500">
              บัญชีผู้ใช้งานในฟาร์ม
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Users className="h-4.5 w-4.5" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">
            {userCount !== null ? `${userCount} บัญชี` : '1 บัญชี'}
          </p>
          <p className="mt-1 text-xs text-slate-500">แบ่งสิทธิ์ Owner / Manager / Staff</p>
        </div>
      </section>

      {/* Module Roadmap & Quick Links */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div
          id="phase-2"
          className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Phase 2: แผนผังเล้า คอก รุ่น & มอนิเตอร์รายตัว
                </h3>
                <p className="text-xs text-slate-500">
                  ฟาร์ม → เล้า → คอก → รุ่นการเลี้ยง → เบอร์หูสุกรรายตัว
                </p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              ถัดไป
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            จัดการผังคอกภายในแต่ละเล้า รับเข้าลูกหมูเป็นรุ่น บันทึกย้ายคอก ชั่งน้ำหนัก และรองรับการติดตามลูกหมูทีละตัว (Tag/RFID) ภายในคอก
          </p>
        </div>

        <div
          id="phase-3"
          className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <Package className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Phase 3: อาหาร คลังสินค้า ยา & วัคซีน
                </h3>
                <p className="text-xs text-slate-500">ตัดสต็อกอัตโนมัติและแจ้งเตือนโปรแกรมวัคซีน</p>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
              วางแผนแล้ว
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            บันทึกการให้อาหารหน้าคอกผ่านมือถือ ตัดยอดสต็อกและลงต้นทุนรุ่นอัตโนมัติ พร้อมแจ้งเตือนสต็อกใกล้หมดและกำหนดฉีดวัคซีน
          </p>
        </div>

        <div
          id="phase-4"
          className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Landmark className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Phase 4: การขาย ต้นทุน & หักผ่อนธนาคารอัตโนมัติ
                </h3>
                <p className="text-xs text-slate-500">
                  หักค่างวดรายเดือน/ไตรมาส และกันสำรองหลังปิดยอดขาย
                </p>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
              วางแผนแล้ว
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            สรุปต้นทุนต่อตัว/ต่อกก. และคำนวณ Waterfall หลังขาย: หักต้นทุน → ตัดชำระ/กันสำรองค่างวดธนาคาร → สรุปกำไรสุทธิและ ROI
          </p>
        </div>

        <div
          id="phase-5"
          className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Phase 5: คำนวณค่าแรงพนักงานอัตโนมัติ & โบนัสผลงานรุ่น
                </h3>
                <p className="text-xs text-slate-500">
                  เงินเดือน/รายวัน + บาทต่อตัวที่รอดขาย + โบนัส FCR/อัตรารอด
                </p>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
              วางแผนแล้ว
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            บันทึกวันทำงานและผูกพนักงานกับเล้าที่ดูแล คำนวณค่าแรงและโบนัสผลงานอัตโนมัติพร้อมปันส่วนเข้าต้นทุนแต่ละรุ่น
          </p>
        </div>
      </section>

      {/* Quick Admin Actions */}
      {(user?.role === 'OWNER' || user?.role === 'MANAGER') && (
        <section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">เครื่องมือระบบที่พร้อมใช้งานตอนนี้</h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Link
              href="/users"
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-emerald-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">จัดการผู้ใช้งานและบทบาท</p>
                  <p className="text-xs text-slate-500">สร้างบัญชี Manager/Staff และควบคุมการเข้าถึง</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>

            <Link
              href="/audit-logs"
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <div className="flex items-center gap-3">
                <ClipboardList className="h-5 w-5 text-sky-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">ตรวจสอบประวัติการใช้งาน (Audit Log)</p>
                  <p className="text-xs text-slate-500">ติดตามการเข้าสู่ระบบและการแก้ไขข้อมูลสำคัญ</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>
          </div>
        </section>
      )}
    </AppShell>
  );
}


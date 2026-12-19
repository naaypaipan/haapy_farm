'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Building2,
  ClipboardList,
  Landmark,
  LayoutDashboard,
  LogOut,
  Package,
  ShieldCheck,
  UserCircle2,
  Users,
  Wallet,
} from 'lucide-react';
import { ROLE_LABELS_TH, type UserRole } from '@happy-farm/shared';
import { useAuth } from '@/context/AuthContext';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
  badge?: string;
  mobilePrimary?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'แดชบอร์ด',
    href: '/',
    icon: LayoutDashboard,
    roles: ['OWNER', 'MANAGER', 'STAFF'],
    mobilePrimary: true,
  },
  {
    label: 'เล้า คอก & รายตัว',
    href: '/#phase-2',
    icon: Building2,
    roles: ['OWNER', 'MANAGER', 'STAFF'],
    badge: 'Phase 2',
  },
  {
    label: 'อาหาร ยา & คลัง',
    href: '/#phase-3',
    icon: Package,
    roles: ['OWNER', 'MANAGER', 'STAFF'],
    badge: 'Phase 3',
  },
  {
    label: 'ขาย & ผ่อนธนาคาร',
    href: '/#phase-4',
    icon: Landmark,
    roles: ['OWNER', 'MANAGER'],
    badge: 'Phase 4',
  },
  {
    label: 'ค่าแรงพนักงาน',
    href: '/#phase-5',
    icon: Wallet,
    roles: ['OWNER'],
    badge: 'Phase 5',
  },
  {
    label: 'จัดการผู้ใช้งาน',
    href: '/users',
    icon: Users,
    roles: ['OWNER', 'MANAGER'],
    mobilePrimary: true,
  },
  {
    label: 'ประวัติระบบ',
    href: '/audit-logs',
    icon: ClipboardList,
    roles: ['OWNER', 'MANAGER'],
    mobilePrimary: true,
  },
  {
    label: 'บัญชีของฉัน',
    href: '/profile',
    icon: UserCircle2,
    roles: ['OWNER', 'MANAGER', 'STAFF'],
    mobilePrimary: true,
  },
];

const ROLE_BADGE_STYLE: Record<UserRole, string> = {
  OWNER: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  MANAGER: 'bg-sky-50 text-sky-700 border-sky-200',
  STAFF: 'bg-amber-50 text-amber-700 border-amber-200',
};

export function AppShell({
  title,
  subtitle,
  allowedRoles,
  children,
}: {
  title: string;
  subtitle?: string;
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}) {
  const { user, isLoading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [isLoading, user, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f8f6]">
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white px-8 py-6 shadow-sm">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-emerald-600 border-t-transparent" />
          <p className="text-sm font-medium text-slate-600">กำลังตรวจสอบสิทธิ์เข้าใช้งาน...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const isRoleAllowed = !allowedRoles || allowedRoles.includes(user.role);
  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const mobileNav = visibleNav.filter((item) => item.mobilePrimary);

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <div className="min-h-screen bg-[#f5f8f6] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-68 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-slate-900">Happy Farm</p>
            <p className="text-xs text-slate-500">ระบบบริหารฟาร์มหมูขุน</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const isActive = item.href === pathname;
            const isPlaceholder = item.href.includes('#');

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700'
                    : isPlaceholder
                      ? 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                      : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4.5 w-4.5 ${
                      isActive ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  />
                  {item.label}
                </span>
                {item.badge && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="mb-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold text-slate-900">{user.fullName}</p>
              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${ROLE_BADGE_STYLE[user.role]}`}
              >
                {ROLE_LABELS_TH[user.role]}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-500">@{user.username}</p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-4 w-4" />
            ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-68">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur lg:px-8">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-slate-900">{title}</h1>
            {subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`hidden rounded-full border px-2.5 py-1 text-xs font-semibold sm:inline-flex ${ROLE_BADGE_STYLE[user.role]}`}
            >
              <ShieldCheck className="mr-1 h-3.5 w-3.5" />
              {ROLE_LABELS_TH[user.role]}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 lg:hidden"
            >
              <LogOut className="h-4 w-4" />
              ออก
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 lg:px-8 lg:pb-10">
          {!isRoleAllowed ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
              <p className="text-base font-semibold text-amber-900">
                คุณไม่มีสิทธิ์เข้าถึงหน้านี้
              </p>
              <p className="mt-1 text-sm text-amber-700">
                สิทธิ์ปัจจุบันของคุณคือ {ROLE_LABELS_TH[user.role]} กรุณาติดต่อเจ้าของฟาร์มหากต้องการสิทธิ์เพิ่มเติม
              </p>
              <Link
                href="/"
                className="mt-4 inline-flex items-center rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
              >
                กลับไปหน้าแดชบอร์ด
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation (Barn-Friendly Large Touch Targets) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden">
        <div className="grid h-16 grid-cols-4">
          {mobileNav.slice(0, 4).map((item) => {
            const Icon = item.icon;
            const isActive = item.href === pathname;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  isActive ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}


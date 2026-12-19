'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { ROLE_LABELS_TH, type AuditLogDTO } from '@happy-farm/shared';
import { AppShell } from '@/components/AppShell';
import { ApiError, apiRequest } from '@/lib/api';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<AuditLogDTO[]>('/api/audit-logs?limit=100');
      setLogs(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'ไม่สามารถโหลดประวัติระบบได้');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  return (
    <AppShell
      title="ประวัติการใช้งานระบบ (Audit Log)"
      subtitle="บันทึกการเข้าสู่ระบบ การจัดการบัญชี และธุรกรรมสำคัญของฟาร์ม"
      allowedRoles={['OWNER', 'MANAGER']}
    >
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => void loadLogs()}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          รีเฟรชรายการ
        </button>
        <span className="text-xs text-slate-500">แสดงล่าสุด {logs.length} รายการ</span>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <ShieldAlert className="h-4 w-4" />
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-5 py-3.5">วัน-เวลา</th>
                <th className="px-5 py-3.5">ผู้ดำเนินการ</th>
                <th className="px-5 py-3.5">เหตุการณ์</th>
                <th className="px-5 py-3.5">รายละเอียด</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-slate-500">
                    กำลังโหลดข้อมูล...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-slate-500">
                    ยังไม่มีบันทึกเหตุการณ์
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500 tabular-nums">
                      {new Date(log.createdAt).toLocaleString('th-TH', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{log.actorName}</p>
                      {log.actorRole && (
                        <p className="text-[11px] text-slate-500">
                          {ROLE_LABELS_TH[log.actorRole]}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-lg bg-slate-100 px-2 py-1 font-mono text-[11px] font-semibold text-slate-700">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{log.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}


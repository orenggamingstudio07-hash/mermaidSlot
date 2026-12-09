import React, { useCallback, useEffect, useState } from 'react';
import { FileClock } from 'lucide-react';
import Pagination from '../components/Pagination';
import { formatDateTime } from '../utils/formatters';

export default function AuditLogsPage({ token }) {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [data, setData] = useState({
    items: [],
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 1,
  });

  const loadAudit = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/audit?page=${page}&size=${size}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch {
      // Ignore transient error
    }
  }, [token, page, size]);

  useEffect(() => {
    loadAudit();
  }, [loadAudit]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
          <FileClock className="w-5 h-5 text-indigo-600" />
          <span>Admin Audit Trail</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Chronological record of all house profit updates, jackpot adjustments, and player actions.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="divide-y divide-slate-100">
          {data.items.map((log) => (
            <div
              key={log.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-extrabold tracking-wider">
                    {log.action}
                  </span>
                  <span className="text-[11px] text-slate-500">by {log.actor || 'admin'}</span>
                </div>
                <div className="text-xs text-slate-700 mt-1">{log.details}</div>
              </div>
              <div className="text-[11px] text-slate-400 whitespace-nowrap">
                {formatDateTime(log.createdAt)}
              </div>
            </div>
          ))}
          {data.items.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-400">
              No audit entries recorded yet.
            </div>
          )}
        </div>

        <Pagination
          page={data.page}
          size={data.size}
          totalElements={data.totalElements}
          totalPages={data.totalPages}
          onPageChange={setPage}
          onSizeChange={(newSize) => {
            setSize(newSize);
            setPage(0);
          }}
        />
      </div>
    </div>
  );
}

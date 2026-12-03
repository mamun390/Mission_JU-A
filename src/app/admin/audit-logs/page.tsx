"use client";

import { useEffect, useState } from "react";
import { formatDhakaDateTime } from "@/lib/exam-lifecycle";

interface LogRow {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  users: { name: string; role: string } | null;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<LogRow[]>([]);

  useEffect(() => {
    fetch("/api/admin/audit-logs")
      .then((r) => r.json())
      .then((d) => setLogs(d.logs ?? []));
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-8">
      <h1 className="text-2xl font-bold text-[#7C2D1D]">অ্যাডমিন অডিট লগ</h1>

      <div className="rounded-2xl border border-[#E6DDD4] bg-[#FFFDF9] p-5 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E6DDD4] text-[#5C4D47]">
                <th className="py-2 pr-3">সময়</th>
                <th className="py-2 pr-3">ব্যবহারকারী</th>
                <th className="py-2 pr-3">অ্যাকশন</th>
                <th className="py-2 pr-3">এনটিটি</th>
                <th className="py-2">বিস্তারিত</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DDD4]">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 pr-3 text-xs text-[#5C4D47]">
                    {formatDhakaDateTime(l.created_at)}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-[#7C2D1D]">
                    {l.users?.name ?? "System"} ({l.users?.role ?? "-"})
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-xs">{l.action}</td>
                  <td className="py-2.5 pr-3 text-xs">
                    {l.entity_type} {l.entity_id ? `(${l.entity_id.slice(0, 8)})` : ""}
                  </td>
                  <td className="py-2.5 font-mono text-xs text-[#5C4D47]">
                    {l.metadata ? JSON.stringify(l.metadata) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

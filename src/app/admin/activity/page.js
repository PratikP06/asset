"use client";

import useAdminData from "@/components/admin/useAdminData";
import {
  PageHeader,
  Loading,
  ErrorState,
  EmptyState,
  Badge,
  formatDate,
} from "@/components/admin/ui";

export default function AdminActivity() {
  const { data, loading, error } = useAdminData("/api/admin/activity");
  const logs = data ? data.logs : [];

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <PageHeader
        title="Activity Log"
        desc="Recent administrative actions across the system."
      />

      <div className="admin-table-wrap">
        {logs.length === 0 ? (
          <EmptyState message="No activity recorded." />
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Admin</th>
                <th>Action</th>
                <th>Entity Type</th>
                <th>Entity ID</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{log.user.name}</td>
                  <td>{log.action}</td>
                  <td><Badge value={log.entityType} /></td>
                  <td style={{ fontFamily: "monospace" }}>{log.entityId}</td>
                  <td>{formatDate(log.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
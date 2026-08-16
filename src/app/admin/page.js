"use client";

import useAdminData from "@/components/admin/useAdminData";
import { PageHeader, Loading, ErrorState, EmptyState, Badge, formatDate } from "@/components/admin/ui";
import StatCard from "@/components/admin/StatCard";

export default function AdminDashboard() {
  const { data, loading, error } = useAdminData("/api/admin/dashboard");

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!data) return <EmptyState message="No dashboard data available." />;

  const stats = [
    { label: "Total Users", value: data.stats.totalUsers },
    { label: "Active Departments", value: data.stats.activeDepartments },
    { label: "Total Assets", value: data.stats.totalAssets },
    { label: "Available Assets", value: data.stats.availableAssets },
    { label: "Allocated Assets", value: data.stats.allocatedAssets },
    { label: "Under Maintenance", value: data.stats.assetsUnderMaintenance },
    { label: "Open Maintenance", value: data.stats.openMaintenance },
    { label: "Open Audits", value: data.stats.openAudits },
  ];

  return (
    <div>
      <PageHeader
        title="Dashboard"
        desc="Overview of the AssetFlow organization."
      />

      <div className="admin-stats-grid">
        {stats.map((stat) => (
          <StatCard key={stat.label} label={stat.label} value={stat.value} />
        ))}
      </div>

      <div className="admin-card">
        <h2>Recent Activity</h2>
        {data.recentActivity.length === 0 ? (
          <EmptyState message="No recent activity recorded." />
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Admin</th>
                <th>Action</th>
                <th>Entity</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {data.recentActivity.map((log) => (
                <tr key={log.id}>
                  <td>{log.user.name}</td>
                  <td>{log.action}</td>
                  <td>
                    <Badge value={log.entityType} />
                  </td>
                  <td>{formatDate(log.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="admin-card">
        <h2>Recent Maintenance Requests</h2>
        {data.recentMaintenance.length === 0 ? (
          <EmptyState message="No maintenance requests yet." />
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Asset</th>
                <th>Description</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Requested By</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {data.recentMaintenance.map((request) => (
                <tr key={request.id}>
                  <td>
                    {request.asset.assetTag} — {request.asset.name}
                  </td>
                  <td>{request.description}</td>
                  <td>
                    <Badge value={request.priority} />
                  </td>
                  <td>
                    <Badge value={request.status} />
                  </td>
                  <td>{request.requestedBy.name}</td>
                  <td>{formatDate(request.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
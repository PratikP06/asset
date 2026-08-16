"use client";

import Link from "next/link";
import useAdminData from "@/components/admin/useAdminData";
import {
  PageHeader,
  Loading,
  ErrorState,
  EmptyState,
} from "@/components/admin/ui";

const SUMMARY = [
  { key: "totalUsers", label: "Total users" },
  { key: "activeDepartments", label: "Active departments" },
  { key: "totalAssets", label: "Total assets" },
  { key: "availableAssets", label: "Available assets" },
  { key: "pendingMaintenance", label: "Pending maintenance" },
  { key: "pendingTransfers", label: "Pending transfers" },
];

const NEEDS_ATTENTION = [
  {
    key: "overdueAllocations",
    label: "Overdue allocations",
    href: "/admin/assets",
    countKey: "overdueAllocations",
  },
  {
    key: "pendingMaintenance",
    label: "Pending maintenance approvals",
    href: "/admin/maintenance",
    countKey: "pendingMaintenance",
  },
  {
    key: "pendingTransfers",
    label: "Pending transfer approvals",
    href: "/admin/assets",
    countKey: "pendingTransfers",
  },
  {
    key: "openAudits",
    label: "Open audit cycles",
    href: "/admin/audits",
    countKey: "openAudits",
  },
];

const QUICK_ACTIONS = [
  { label: "Add department", href: "/admin/departments", description: "Create a department" },
  { label: "Manage users", href: "/admin/users", description: "Add or update users" },
  { label: "Add category", href: "/admin/categories", description: "Create an asset category" },
  { label: "Register asset", href: "/admin/assets", description: "Add an asset to the registry" },
];

function timeAgo(dateValue) {
  const seconds = Math.floor((Date.now() - new Date(dateValue).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export default function AdminDashboard() {
  const { data, loading, error } = useAdminData("/api/admin/dashboard");

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!data) return <EmptyState message="No dashboard data available." />;

  const stats = data.stats || {};

  const systemOverview = [
    { label: "Active users", value: stats.activeUsers },
    { label: "Inactive users", value: stats.inactiveUsers },
    { label: "Departments", value: stats.totalDepartments },
  ];

  return (
    <div>
      <PageHeader
        title="Admin Overview"
        desc="Operations control across users, assets, maintenance, transfers, and audits."
      />

      <section className="admin-card">
        <h2>Summary</h2>
        <div className="admin-stats-grid">
          {SUMMARY.map((item) => (
            <div className="admin-stat-card" key={item.key}>
              <div className="admin-stat-label">{item.label}</div>
              <div className="admin-stat-value">{stats[item.key] ?? 0}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="admin-dash-grid">
        <div className="admin-dash-stack">
          <section className="admin-card">
            <h2>Needs attention</h2>
            {NEEDS_ATTENTION.every((item) => !(stats[item.countKey] > 0)) ? (
              <EmptyState message="Nothing needs attention right now." />
            ) : (
              <ul className="admin-needs-list">
                {NEEDS_ATTENTION.map((item) => {
                  const count = stats[item.countKey] ?? 0;
                  return (
                    <li className="admin-needs-item" key={item.key}>
                      <span className="admin-needs-label">{item.label}</span>
                      <span
                        className={`admin-needs-count${
                          count > 0 ? " attention" : ""
                        }`}
                      >
                        {count}
                      </span>
                      <Link className="admin-needs-link" href={item.href}>
                        View
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="admin-card">
            <h2>Quick actions</h2>
            <div className="admin-quick-grid">
              {QUICK_ACTIONS.map((action) => (
                <Link
                  className="admin-quick-link"
                  key={action.label}
                  href={action.href}
                >
                  <span className="admin-quick-title">{action.label}</span>
                  <span className="admin-quick-sub">{action.description}</span>
                </Link>
              ))}
            </div>
          </section>
        </div>

        <div className="admin-dash-stack">
          <section className="admin-card">
            <h2>Recent activity</h2>
            {data.recentActivity.length === 0 ? (
              <EmptyState message="No activity recorded yet." />
            ) : (
              <ul className="dash-activity-list">
                {data.recentActivity.map((log) => (
                  <li className="dash-activity-item" key={log.id}>
                    <span className="dash-activity-action">{log.action}</span>
                    <span className="dash-activity-meta">
                      · {log.user.name} · {log.entityType.toLowerCase()}
                    </span>
                    <span className="dash-activity-time">
                      {timeAgo(log.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Link className="dash-link-more" href="/admin/activity">
              View all activity
            </Link>
          </section>

          <section className="admin-card">
            <h2>System overview</h2>
            <ul className="admin-overview-list">
              {systemOverview.map((item) => (
                <li className="admin-overview-row" key={item.label}>
                  <span className="admin-overview-label">{item.label}</span>
                  <span className="admin-overview-value">{item.value ?? 0}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

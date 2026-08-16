import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "../lib/session";
import prisma from "../lib/prisma";
import Shell from "@/components/Shell";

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

export default async function Home() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const isAdmin = session.role === "ADMIN";
  const now = new Date();
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  let data;
  let error = null;

  try {
    const [
      totalAssets,
      allocatedAssets,
      availableAssets,
      activeBookings,
      pendingTransfers,
      upcomingReturns,
      overdueReturns,
      recentActivity,
    ] = await Promise.all([
      prisma.asset.count(),
      prisma.asset.count({ where: { status: "ALLOCATED" } }),
      prisma.asset.count({ where: { status: "AVAILABLE" } }),
      prisma.booking.count({ where: { status: { in: ["UPCOMING", "ONGOING"] } } }),
      prisma.transferRequest.count({ where: { status: "REQUESTED" } }),
      prisma.allocation.count({
        where: {
          status: "ACTIVE",
          expectedReturnDate: { gte: now, lte: sevenDaysFromNow },
        },
      }),
      prisma.allocation.count({
        where: {
          status: { in: ["ACTIVE", "OVERDUE"] },
          expectedReturnDate: { lt: now },
        },
      }),
      prisma.activityLog.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          action: true,
          entityType: true,
          createdAt: true,
          user: { select: { name: true } },
        },
      }),
    ]);

    data = {
      metrics: [
        { label: "Total assets", value: totalAssets },
        { label: "Allocated", value: allocatedAssets },
        { label: "Available", value: availableAssets },
        { label: "Active bookings", value: activeBookings },
        { label: "Pending transfers", value: pendingTransfers },
        { label: "Upcoming returns", value: upcomingReturns },
      ],
      overdueReturns,
      recentActivity,
    };
  } catch {
    error =
      "We could not load your dashboard right now. Please try again in a moment.";
  }

  const quickActions = [
    {
      label: "Register asset",
      href: "/admin/assets",
      description: "Add a new asset to the registry",
      enabled: true,
    },
    {
      label: "Allocate asset",
      href: "/admin/allocations",
      description: "Allocate an asset to a team or person",
      enabled: false,
    },
    {
      label: "Book resource",
      href: "/bookings",
      description: "Reserve a bookable resource",
      enabled: false,
    },
    {
      label: "Raise maintenance request",
      href: "/maintenance",
      description: "Report an issue with an asset",
      enabled: false,
    },
  ];

  return (
    <Shell name={session.name} role={session.role}>
      <div className="dash-heading">
        <h1>Dashboard</h1>
        <p>
          Welcome back, {session.name}. Here is today&rsquo;s overview of your assets.
        </p>
      </div>

      {error && <div className="dash-error">{error}</div>}

      {!error && data && (
        <>
          <section>
            <h2 className="dash-section-title">Today’s Overview</h2>
            <div className="dash-stats-grid">
              {data.metrics.map((metric) => (
                <div className="dash-stat-card" key={metric.label}>
                  <div className="dash-stat-label">{metric.label}</div>
                  <div className="dash-stat-value">{metric.value}</div>
                </div>
              ))}
            </div>
          </section>

{data.overdueReturns > 0 && (
              <div className="dash-alert">
                <span>
                  Overdue return{data.overdueReturns === 1 ? "" : "s"}:{" "}
                  <strong>{data.overdueReturns}</strong> active allocation
                  {data.overdueReturns === 1 ? " is" : "s are"} past due.
                  {isAdmin ? (
                    <>
                      {" "}
                      <Link href="/admin/allocations">View allocations</Link>
                    </>
                  ) : (
                    " Please contact an administrator."
                  )}
                </span>
              </div>
            )}

          <section>
            <h2 className="dash-section-title">Quick actions</h2>
            <div className="dash-actions-grid">
              {quickActions.map((action) =>
                action.enabled ? (
                  <Link key={action.label} href={action.href} className="dash-action-card">
                    <span className="dash-action-title">{action.label}</span>
                    <span className="dash-action-sub">{action.description}</span>
                  </Link>
                ) : (
                  <div
                    key={action.label}
                    className="dash-action-card"
                    style={{ opacity: 0.5, cursor: "not-allowed" }}
                  >
                    <span className="dash-action-title">{action.label}</span>
                    <span className="dash-action-sub">Coming soon</span>
                  </div>
                )
              )}
            </div>
          </section>

          <section>
            <h2 className="dash-section-title">Recent activity</h2>
            {data.recentActivity.length === 0 ? (
              <p className="dash-empty">No activity recorded yet.</p>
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
            {isAdmin && (
              <Link href="/admin/activity" className="dash-link-more">
                View all activity
              </Link>
            )}
          </section>
        </>
      )}
    </Shell>
  );
}
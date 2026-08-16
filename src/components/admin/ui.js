export function PageHeader({ title, desc }) {
  return (
    <>
      <h1 className="admin-page-title">{title}</h1>
      {desc && <p className="admin-page-desc">{desc}</p>}
    </>
  );
}

export function Loading() {
  return <div className="admin-loading">Loading…</div>;
}

export function ErrorState({ message }) {
  return <div className="admin-error">Error: {message}</div>;
}

export function EmptyState({ message }) {
  return <div className="admin-empty">{message}</div>;
}

export function StatusBar({ children }) {
  return <div className="admin-status-bar">{children}</div>;
}

const badgeClassByValue = {
  active: "admin-badge-active",
  available: "admin-badge-available",
  open: "admin-badge-open",
  approved: "admin-badge-approved",
  all: "admin-badge-active",
  inactive: "admin-badge-inactive",
  allocated: "admin-badge-neutral",
  reserved: "admin-badge-neutral",
  requested: "admin-badge-neutral",
  pending: "admin-badge-neutral",
  upcoming: "admin-badge-neutral",
  under_maintenance: "admin-badge-maintenance",
  technician_assigned: "admin-badge-maintenance",
  in_progress: "admin-badge-maintenance",
  ongoing: "admin-badge-maintenance",
};

export function Badge({ value }) {
  const key = String(value || "").toLowerCase();
  const className = badgeClassByValue[key] || "admin-badge-neutral";
  return (
    <span className={`admin-badge ${className}`}>
      {String(value || "").replace(/_/g, " ").toLowerCase()}
    </span>
  );
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
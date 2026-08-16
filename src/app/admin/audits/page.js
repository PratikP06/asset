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

export default function AdminAudits() {
  const { data, loading, error } = useAdminData("/api/admin/audits");
  const cycles = data ? data.cycles : [];

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <PageHeader
        title="Audits"
        desc="Oversight of audit cycles, assignments, and results."
      />

      {cycles.length === 0 ? (
        <EmptyState message="No audit cycles yet." />
      ) : (
        cycles.map((cycle) => (
          <div className="admin-card" key={cycle.id}>
            <h2>
              {cycle.scopeDepartment ? cycle.scopeDepartment.name : "Department-wide"}
              {cycle.scopeLocation ? ` — ${cycle.scopeLocation}` : ""}
            </h2>
            <div className="admin-status-bar">
              <Badge value={cycle.status} />
              <span className="admin-text">
                {formatDate(cycle.startDate)} → {formatDate(cycle.endDate)}
              </span>
              <span className="admin-text">Created by {cycle.createdBy.name}</span>
            </div>

            <h3 style={{ fontSize: "0.95rem", margin: "1rem 0 0.5rem" }}>
              Auditors
            </h3>
            {cycle.assignments.length === 0 ? (
              <p className="admin-empty" style={{ textAlign: "left", padding: "0.5rem 0" }}>
                No auditors assigned.
              </p>
            ) : (
              <ul style={{ margin: 0, paddingLeft: "1.2rem" }}>
                {cycle.assignments.map((assignment) => (
                  <li key={assignment.id}>{assignment.auditor.name}</li>
                ))}
              </ul>
            )}

            <h3 style={{ fontSize: "0.95rem", margin: "1rem 0 0.5rem" }}>
              Results ({cycle.results.length})
            </h3>
            {cycle.results.length === 0 ? (
              <p className="admin-empty" style={{ textAlign: "left", padding: "0.5rem 0" }}>
                No results recorded.
              </p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Asset</th>
                      <th>Result</th>
                      <th>Auditor</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cycle.results.map((result) => (
                      <tr key={result.id}>
                        <td>{result.asset.assetTag} — {result.asset.name}</td>
                        <td><Badge value={result.result} /></td>
                        <td>{result.auditor.name}</td>
                        <td>{result.notes || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
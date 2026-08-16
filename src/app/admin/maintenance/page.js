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

export default function AdminMaintenance() {
  const { data, loading, error } = useAdminData("/api/admin/maintenance");
  const requests = data ? data.requests : [];

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <PageHeader
        title="Maintenance"
        desc="Oversight of maintenance requests."
      />

      <div className="admin-table-wrap">
        {requests.length === 0 ? (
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
                <th>Technician</th>
                <th>Requested</th>
                <th>Resolved</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id}>
                  <td>
                    {request.asset.assetTag} — {request.asset.name}
                  </td>
                  <td>{request.description}</td>
                  <td><Badge value={request.priority} /></td>
                  <td><Badge value={request.status} /></td>
                  <td>{request.requestedBy.name}</td>
                  <td>{request.technician ? request.technician.name : "—"}</td>
                  <td>{formatDate(request.createdAt)}</td>
                  <td>{formatDate(request.resolvedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
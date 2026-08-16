"use client";

import { useState } from "react";
import useAdminData from "@/components/admin/useAdminData";
import {
  PageHeader,
  Loading,
  ErrorState,
  EmptyState,
  Badge,
  formatDate,
} from "@/components/admin/ui";

const ALLOWED_ROLES = ["EMPLOYEE", "DEPARTMENT_HEAD", "ASSET_MANAGER"];

export default function AdminUsers() {
  const { data, loading, error, reload } = useAdminData("/api/admin/users");
  const [message, setMessage] = useState(null);
  const [busyIds, setBusyIds] = useState({});

  const users = data ? data.users : [];

  async function updateUser(id, updates) {
    setMessage(null);
    setBusyIds((prev) => ({ ...prev, [id]: true }));
    try {
      const response = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to update user.");
      setMessage({ type: "success", text: payload.message });
      reload();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setBusyIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  }

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <PageHeader
        title="Users"
        desc="Manage user roles and account status. ADMIN access cannot be granted here."
      />

      {message && (
        <div className={`admin-message admin-${message.type}`}>{message.text}</div>
      )}

      <div className="admin-table-wrap">
        {users.length === 0 ? (
          <EmptyState message="No users found." />
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Role</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{user.department ? user.department.name : "—"}</td>
                  <td>
                    <select
                      className="admin-select"
                      value={user.role}
                      disabled={Boolean(busyIds[user.id])}
                      onChange={(e) => updateUser(user.id, { role: e.target.value })}
                    >
                      {ALLOWED_ROLES.map((role) => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button
                      className={`admin-button admin-button-sm ${
                        user.status === "ACTIVE"
                          ? "admin-button-secondary"
                          : ""
                      }`}
                      disabled={Boolean(busyIds[user.id])}
                      onClick={() =>
                        updateUser(user.id, {
                          status: user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
                        })
                      }
                    >
                      <Badge value={user.status} />
                    </button>
                  </td>
                  <td>{formatDate(user.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
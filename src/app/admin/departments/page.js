"use client";

import { useState } from "react";
import useAdminData from "@/components/admin/useAdminData";
import {
  PageHeader,
  Loading,
  ErrorState,
  EmptyState,
  Badge,
} from "@/components/admin/ui";

const STATUSES = ["ACTIVE", "INACTIVE"];

export default function AdminDepartments() {
  const {
    data,
    loading,
    error,
    reload: reloadDepartments,
  } = useAdminData("/api/admin/departments");

  const contacts = useAdminData("/api/admin/users");

  const [create, setCreate] = useState({
    name: "",
    status: "ACTIVE",
    parentDepartmentId: "",
    headId: "",
  });

  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(null);

  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  const departments = data ? data.departments : [];
  const users = contacts.data ? contacts.data.users : [];

  async function handleCreate(event) {
    event.preventDefault();
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch("/api/admin/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: create.name,
          status: create.status,
          parentDepartmentId: create.parentDepartmentId || null,
          headId: create.headId || null,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to create department.");
      setMessage({ type: "success", text: payload.message });
      setCreate({ name: "", status: "ACTIVE", parentDepartmentId: "", headId: "" });
      reloadDepartments();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  }

  function startEdit(department) {
    setEditingId(department.id);
    setDraft({
      name: department.name,
      status: department.status,
      parentDepartmentId: department.parentDepartment
        ? department.parentDepartment.id
        : "",
      headId: department.head ? department.head.id : "",
    });
  }

  async function handleUpdate(event) {
    event.preventDefault();
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/departments/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.name,
          status: draft.status,
          parentDepartmentId: draft.parentDepartmentId || null,
          headId: draft.headId || null,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to update department.");
      setMessage({ type: "success", text: payload.message });
      setEditingId(null);
      setDraft(null);
      reloadDepartments();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  }

  if (loading || contacts.loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (contacts.error) return <ErrorState message={contacts.error} />;

  return (
    <div>
      <PageHeader
        title="Departments"
        desc="Create and manage organizational departments."
      />

      {message && (
        <div className={`admin-message admin-${message.type}`}>{message.text}</div>
      )}

      <div className="admin-card">
        <h2>Create Department</h2>
        <form className="admin-form" onSubmit={handleCreate}>
          <div className="admin-field">
            <label className="admin-label" htmlFor="dept-name">Name</label>
            <input
              id="dept-name"
              className="admin-input"
              value={create.name}
              onChange={(e) => setCreate({ ...create, name: e.target.value })}
              required
            />
          </div>

          <div className="admin-field">
            <label className="admin-label" htmlFor="dept-status">Status</label>
            <select
              id="dept-status"
              className="admin-select"
              value={create.status}
              onChange={(e) => setCreate({ ...create, status: e.target.value })}
            >
              {STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="admin-field">
            <label className="admin-label" htmlFor="dept-parent">Parent Department</label>
            <select
              id="dept-parent"
              className="admin-select"
              value={create.parentDepartmentId}
              onChange={(e) => setCreate({ ...create, parentDepartmentId: e.target.value })}
            >
              <option value="">None</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </div>

          <div className="admin-field">
            <label className="admin-label" htmlFor="dept-head">Department Head</label>
            <select
              id="dept-head"
              className="admin-select"
              value={create.headId}
              onChange={(e) => setCreate({ ...create, headId: e.target.value })}
            >
              <option value="">None</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </div>

          <button className="admin-button" type="submit" disabled={busy}>
            {busy ? "Creating…" : "Create"}
          </button>
        </form>
      </div>

      <div className="admin-table-wrap">
        {departments.length === 0 ? (
          <EmptyState message="No departments yet." />
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Status</th>
                <th>Parent</th>
                <th>Head</th>
                <th>Members</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((department) => {
                if (editingId === department.id) {
                  return (
                    <tr key={department.id}>
                      <td>
                        <input
                          className="admin-input"
                          value={draft.name}
                          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                          required
                        />
                      </td>
                      <td>
                        <select
                          className="admin-select"
                          value={draft.status}
                          onChange={(e) => setDraft({ ...draft, status: e.target.value })}
                        >
                          {STATUSES.map((status) => (
                            <option key={status} value={status}>{status}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <select
                          className="admin-select"
                          value={draft.parentDepartmentId}
                          onChange={(e) => setDraft({ ...draft, parentDepartmentId: e.target.value })}
                        >
                          <option value="">None</option>
                          {departments
                            .filter((d) => d.id !== department.id)
                            .map((d) => (
                              <option key={d.id} value={d.id}>{d.name}</option>
                            ))}
                        </select>
                      </td>
                      <td>
                        <select
                          className="admin-select"
                          value={draft.headId}
                          onChange={(e) => setDraft({ ...draft, headId: e.target.value })}
                        >
                          <option value="">None</option>
                          {users.map((user) => (
                            <option key={user.id} value={user.id}>{user.name}</option>
                          ))}
                        </select>
                      </td>
                      <td>{department._count.users}</td>
                      <td>
                        <div className="admin-inline-form">
                          <button className="admin-button admin-button-sm" onClick={handleUpdate} disabled={busy}>
                            Save
                          </button>
                          <button
                            className="admin-button admin-button-sm admin-button-secondary"
                            onClick={() => {
                              setEditingId(null);
                              setDraft(null);
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={department.id}>
                    <td>{department.name}</td>
                    <td><Badge value={department.status} /></td>
                    <td>{department.parentDepartment ? department.parentDepartment.name : "—"}</td>
                    <td>{department.head ? department.head.name : "—"}</td>
                    <td>{department._count.users}</td>
                    <td>
                      <button
                        className="admin-button admin-button-sm admin-button-secondary"
                        onClick={() => startEdit(department)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
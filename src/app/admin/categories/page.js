"use client";

import { useState } from "react";
import useAdminData from "@/components/admin/useAdminData";
import {
  PageHeader,
  Loading,
  ErrorState,
  EmptyState,
} from "@/components/admin/ui";

export default function AdminCategories() {
  const { data, loading, error, reload } = useAdminData("/api/admin/categories");
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [draftName, setDraftName] = useState("");
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  const categories = data ? data.categories : [];

  async function handleCreate(event) {
    event.preventDefault();
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to create category.");
      setMessage({ type: "success", text: payload.message });
      setNewName("");
      reload();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdate(event) {
    event.preventDefault();
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/categories/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: draftName }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to update category.");
      setMessage({ type: "success", text: payload.message });
      setEditingId(null);
      setDraftName("");
      reload();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <PageHeader
        title="Categories"
        desc="Manage asset categories."
      />

      {message && (
        <div className={`admin-message admin-${message.type}`}>{message.text}</div>
      )}

      <div className="admin-card">
        <h2>Create Category</h2>
        <form className="admin-form" onSubmit={handleCreate}>
          <div className="admin-field">
            <label className="admin-label" htmlFor="cat-name">Name</label>
            <input
              id="cat-name"
              className="admin-input"
              placeholder="e.g. Laptop"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
          </div>
          <button className="admin-button" type="submit" disabled={busy}>
            {busy ? "Creating…" : "Create"}
          </button>
        </form>
      </div>

      <div className="admin-table-wrap">
        {categories.length === 0 ? (
          <EmptyState message="No categories yet." />
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Assets</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => {
                if (editingId === category.id) {
                  return (
                    <tr key={category.id}>
                      <td>
                        <input
                          className="admin-input"
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          required
                        />
                      </td>
                      <td>{category._count.assets}</td>
                      <td>
                        <div className="admin-inline-form">
                          <button className="admin-button admin-button-sm" onClick={handleUpdate} disabled={busy}>
                            Save
                          </button>
                          <button
                            className="admin-button admin-button-sm admin-button-secondary"
                            onClick={() => {
                              setEditingId(null);
                              setDraftName("");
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
                  <tr key={category.id}>
                    <td>{category.name}</td>
                    <td>{category._count.assets}</td>
                    <td>
                      <button
                        className="admin-button admin-button-sm admin-button-secondary"
                        onClick={() => {
                          setEditingId(category.id);
                          setDraftName(category.name);
                        }}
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
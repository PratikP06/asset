"use client";

import { useEffect, useState } from "react";

const MANAGER_ROLES = ["ADMIN", "ASSET_MANAGER"];
const PRIORITIES = ["LOW", "MEDIUM", "HIGH"];
const COLUMNS = ["PENDING", "APPROVED", "TECHNICIAN_ASSIGNED", "IN_PROGRESS", "RESOLVED"];

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function PriorityPill({ priority }) {
  const level = String(priority).toLowerCase();
  return (
    <span className={`maint-pill maint-pill-${level}`}>{priority}</span>
  );
}

function StatusPill({ status }) {
  return (
    <span className="maint-pill maint-pill-status">
      {status.replace(/_/g, " ").toLowerCase()}
    </span>
  );
}

export default function MaintenanceApp({ role }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  const [assetId, setAssetId] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [photo, setPhoto] = useState("");

  const [assignMap, setAssignMap] = useState({});

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/maintenance");
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Unable to load maintenance requests.");
      }
      setData(payload);
    } catch (err) {
      setError(err.message || "Unable to load maintenance requests.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch("/api/maintenance");
        const payload = await response.json();
        if (!active) return;
        if (!response.ok) {
          throw new Error(payload.error || "Unable to load maintenance requests.");
        }
        setData(payload);
      } catch (err) {
        if (active) setError(err.message || "Unable to load maintenance requests.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch("/api/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetId, description, priority, photo }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to submit request.");
      setMessage({ type: "success", text: payload.message });
      setAssetId("");
      setDescription("");
      setPriority("MEDIUM");
      setPhoto("");
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
    await load();
  }

  async function handleAction(id, action, extra = {}) {
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/maintenance/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to update request.");
      setMessage({ type: "success", text: payload.message });
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
    await load();
  }

  if (loading) {
    return <div className="admin-loading">Loading maintenance board…</div>;
  }

  if (error) {
    return (
      <div>
        <h1 className="admin-page-title">Maintenance</h1>
        <div className="admin-error">Error: {error}</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <h1 className="admin-page-title">Maintenance</h1>
        <div className="admin-empty">No maintenance data available.</div>
      </div>
    );
  }

  const { requests, users, assets, userId } = data;
  const canManage = MANAGER_ROLES.includes(role);

  const byStatus = (status) => requests.filter((req) => req.status === status);
  const rejected = requests.filter((req) => req.status === "REJECTED");

  function renderActions(req) {
    const isTech = req.technician && req.technician.id === userId;
    const canAct = canManage || isTech;

    if (req.status === "PENDING" && canManage) {
      return (
        <div className="maint-card-actions">
          <button
            className="admin-button admin-button-sm"
            onClick={() => handleAction(req.id, "APPROVE")}
            disabled={busy}
          >
            Approve
          </button>
          <button
            className="admin-button admin-button-sm admin-button-danger"
            onClick={() => handleAction(req.id, "REJECT")}
            disabled={busy}
          >
            Reject
          </button>
        </div>
      );
    }

    if (req.status === "APPROVED" && canManage) {
      const selected = assignMap[req.id] || (users.length ? users[0].id : "");
      return (
        <div className="maint-card-actions">
          <select
            className="admin-select"
            value={selected}
            onChange={(e) => setAssignMap((m) => ({ ...m, [req.id]: e.target.value }))}
          >
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
          <button
            className="admin-button admin-button-sm"
            onClick={() => handleAction(req.id, "ASSIGN", { technicianId: selected })}
            disabled={busy}
          >
            Assign
          </button>
        </div>
      );
    }

    if (req.status === "TECHNICIAN_ASSIGNED" && canAct) {
      return (
        <div className="maint-card-actions">
          <button
            className="admin-button admin-button-sm"
            onClick={() => handleAction(req.id, "START")}
            disabled={busy}
          >
            Start work
          </button>
        </div>
      );
    }

    if (req.status === "IN_PROGRESS" && canAct) {
      return (
        <div className="maint-card-actions">
          <button
            className="admin-button admin-button-sm"
            onClick={() => handleAction(req.id, "RESOLVE")}
            disabled={busy}
          >
            Mark resolved
          </button>
        </div>
      );
    }

    return null;
  }

  return (
    <div>
      <h1 className="admin-page-title">Maintenance</h1>
      <p className="admin-page-desc">
        Report asset issues and track them through to resolution.
      </p>

      {message && (
        <div className={`admin-message admin-${message.type}`}>{message.text}</div>
      )}

      <div className="admin-card">
        <h2>New maintenance request</h2>
        <form className="admin-form" onSubmit={handleCreate}>
          <div className="admin-field">
            <label className="admin-label">Asset</label>
            <select
              className="admin-select"
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
              required
            >
              <option value="">Select an asset</option>
              {assets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.assetTag} — {asset.name}
                </option>
              ))}
            </select>
          </div>

          <div className="admin-field">
            <label className="admin-label">Priority</label>
            <select
              className="admin-select"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {PRIORITIES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div className="admin-field" style={{ flexBasis: "100%" }}>
            <label className="admin-label">Problem description</label>
            <textarea
              className="admin-input"
              rows="3"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="admin-field">
            <label className="admin-label">Issue photo URL (optional)</label>
            <input
              className="admin-input"
              type="url"
              value={photo}
              onChange={(e) => setPhoto(e.target.value)}
            />
          </div>

          <button className="admin-button" type="submit" disabled={busy}>
            {busy ? "Submitting…" : "Submit request"}
          </button>
        </form>
      </div>

      <div className="maint-board">
        {COLUMNS.map((status) => {
          const items = byStatus(status);
          return (
            <div className="maint-column" key={status}>
              <div className="maint-column-header">
                <span>{status.replace(/_/g, " ").toLowerCase()}</span>
                <span className="maint-column-count">{items.length}</span>
              </div>
              {items.length === 0 ? (
                <div className="maint-column-empty">No requests</div>
              ) : (
                items.map((req) => (
                  <div className="maint-card" key={req.id}>
                    <div className="maint-card-title">
                      {req.asset.assetTag} — {req.asset.name}
                    </div>
                    <div className="maint-card-meta">
                      <PriorityPill priority={req.priority} />
                      <StatusPill status={req.status} />
                    </div>
                    <div className="maint-card-meta">
                      Requested by {req.requestedBy.name} · {formatDate(req.createdAt)}
                    </div>
                    {req.technician && (
                      <div className="maint-card-meta">
                        Technician: {req.technician.name}
                      </div>
                    )}
                    <div className="maint-card-desc">{req.description}</div>
                    {renderActions(req)}
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>

      <div className="admin-card">
        <h2>Rejected requests</h2>
        {rejected.length === 0 ? (
          <p className="admin-empty">No rejected requests.</p>
        ) : (
          <ul className="maint-rejected-list">
            {rejected.map((req) => (
              <li className="maint-rejected-item" key={req.id}>
                <PriorityPill priority={req.priority} />
                <StatusPill status={req.status} />
                <span>
                  {req.asset.assetTag} — {req.asset.name}
                </span>
                <span className="alloc-note">
                  by {req.requestedBy.name} · {formatDate(req.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
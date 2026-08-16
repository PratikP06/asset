"use client";

import { useEffect, useState } from "react";

const ALLOCATE_ROLES = ["ADMIN", "ASSET_MANAGER"];
const APPROVE_ROLES = ["ADMIN", "ASSET_MANAGER", "DEPARTMENT_HEAD"];
const ACTIVE_STATUSES = ["ACTIVE", "OVERDUE"];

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

function recipientName(allocation) {
  if (allocation.employee) return allocation.employee.name;
  if (allocation.department) return allocation.department.name;
  return "—";
}

export default function AllocationsApp({ role }) {
  const canAllocate = ALLOCATE_ROLES.includes(role);
  const canApprove = APPROVE_ROLES.includes(role);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  const [filter, setFilter] = useState("");
  const [selectedAssetId, setSelectedAssetId] = useState(null);

  const [recipientType, setRecipientType] = useState("EMPLOYEE");
  const [employeeId, setEmployeeId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [expectedReturnDate, setExpectedReturnDate] = useState("");

  const [destinationType, setDestinationType] = useState("EMPLOYEE");
  const [toEmployeeId, setToEmployeeId] = useState("");
  const [toDepartmentId, setToDepartmentId] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/allocations");
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Unable to load allocations.");
      }
      setData(payload);
    } catch (err) {
      setError(err.message || "Unable to load allocations.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const response = await fetch("/api/allocations");
        const payload = await response.json();
        if (!active) return;
        if (!response.ok) {
          throw new Error(payload.error || "Unable to load allocations.");
        }
        setData(payload);
      } catch (err) {
        if (active) setError(err.message || "Unable to load allocations.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function runMutation(url, options) {
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        ...options,
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Request failed.");
      }
      return { ok: true, message: payload.message };
    } catch (err) {
      return { ok: false, message: err.message };
    } finally {
      setBusy(false);
    }
  }

  async function handleAllocate(event) {
    event.preventDefault();
    setMessage(null);
    const result = await runMutation("/api/allocations", {
      body: JSON.stringify({
        assetId: selectedAsset.id,
        recipientType,
        employeeId: recipientType === "EMPLOYEE" ? employeeId : null,
        departmentId: recipientType === "DEPARTMENT" ? departmentId : null,
        expectedReturnDate: expectedReturnDate || null,
      }),
    });
    setMessage({ type: result.ok ? "success" : "error", text: result.message });
    if (result.ok) {
      setEmployeeId("");
      setDepartmentId("");
      setExpectedReturnDate("");
    }
    await load();
  }

  async function handleTransfer(event) {
    event.preventDefault();
    setMessage(null);
    const result = await runMutation("/api/allocations/transfers", {
      body: JSON.stringify({
        assetId: selectedAsset.id,
        destinationType,
        toEmployeeId: destinationType === "EMPLOYEE" ? toEmployeeId : null,
        toDepartmentId: destinationType === "DEPARTMENT" ? toDepartmentId : null,
      }),
    });
    setMessage({ type: result.ok ? "success" : "error", text: result.message });
    if (result.ok) {
      setToEmployeeId("");
      setToDepartmentId("");
    }
    await load();
  }

  async function handleReturn(allocationId) {
    setMessage(null);
    const result = await runMutation("/api/allocations/return", {
      body: JSON.stringify({ allocationId }),
    });
    setMessage({ type: result.ok ? "success" : "error", text: result.message });
    await load();
  }

  async function handleDecide(id, action) {
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/allocations/transfers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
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
    return <div className="admin-loading">Loading allocations…</div>;
  }

  if (error) {
    return (
      <div>
        <h1 className="admin-page-title">Allocation &amp; Transfer</h1>
        <div className="admin-error">Error: {error}</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <h1 className="admin-page-title">Allocation &amp; Transfer</h1>
        <div className="admin-empty">No allocation data available.</div>
      </div>
    );
  }

  const { assets, users, departments, allocations, transfers } = data;
  const filteredAssets = assets.filter((asset) => {
    const query = filter.trim().toLowerCase();
    if (!query) return true;
    return (
      asset.assetTag.toLowerCase().includes(query) ||
      asset.name.toLowerCase().includes(query)
    );
  });

  const selectedAsset = assets.find((asset) => asset.id === selectedAssetId) || null;
  const activeAllocation = selectedAsset ? selectedAsset.allocations[0] : null;
  const canAllocateForm =
    selectedAsset && selectedAsset.status === "AVAILABLE" && !activeAllocation;

  const activeAllocations = allocations.filter((a) => ACTIVE_STATUSES.includes(a.status));
  const history = allocations.filter((a) => a.status === "RETURNED");

  return (
    <div>
      <h1 className="admin-page-title">Allocation &amp; Transfer</h1>
      <p className="admin-page-desc">
        Allocate assets, process transfers, and review allocation history.
      </p>

      {message && (
        <div className={`admin-message admin-${message.type}`}>{message.text}</div>
      )}

      <div className="alloc-grid">
        <div className="admin-card">
          <h2>Select an asset</h2>
          <input
            className="admin-input alloc-search-input"
            placeholder="Search by tag or name"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <div className="alloc-asset-list">
            {filteredAssets.length === 0 ? (
              <div className="admin-empty">No matching assets.</div>
            ) : (
              filteredAssets.map((asset) => (
                <div
                  key={asset.id}
                  className={`alloc-asset-item${
                    asset.id === selectedAssetId ? " selected" : ""
                  }`}
                  onClick={() => setSelectedAssetId(asset.id)}
                >
                  <div>
                    <div className="alloc-asset-name">{asset.name}</div>
                    <div className="alloc-asset-tag">{asset.assetTag}</div>
                  </div>
                  <span
                    className={`alloc-status-pill`}
                    style={{ textTransform: "lowercase" }}
                  >
                    {asset.status.replace(/_/g, " ").toLowerCase()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          {!selectedAsset ? (
            <div className="alloc-empty-select">
              Select an asset from the list to manage its allocation.
            </div>
          ) : (
            <>
              <div className="alloc-select-summary">
                <h3>
                  {selectedAsset.name}{" "}
                  <span style={{ color: "#6b7280", fontWeight: "normal" }}>
                    ({selectedAsset.assetTag})
                  </span>
                </h3>
                <div className="alloc-meta-row">
                  <span>
                    <b>Category:</b>{" "}
                    {selectedAsset.category ? selectedAsset.category.name : "—"}
                  </span>
                  <span>
                    <b>Status:</b> {selectedAsset.status.replace(/_/g, " ")}
                  </span>
                  {activeAllocation && (
                    <span>
                      <b>Current allocation:</b> {recipientName(activeAllocation)}{" "}
                      since {formatDate(activeAllocation.allocatedAt)}
                    </span>
                  )}
                </div>
              </div>

              {canAllocateForm ? (
                <div className="admin-card">
                  <h2>Allocate asset</h2>
                  <form className="admin-form" onSubmit={handleAllocate}>
                    <div className="admin-field">
                      <label className="admin-label">Recipient type</label>
                      <select
                        className="admin-select"
                        value={recipientType}
                        onChange={(e) => setRecipientType(e.target.value)}
                        disabled={!canAllocate}
                      >
                        <option value="EMPLOYEE">Employee</option>
                        <option value="DEPARTMENT">Department</option>
                      </select>
                    </div>

                    {recipientType === "EMPLOYEE" ? (
                      <div className="admin-field">
                        <label className="admin-label">Employee</label>
                        <select
                          className="admin-select"
                          value={employeeId}
                          onChange={(e) => setEmployeeId(e.target.value)}
                          disabled={!canAllocate}
                          required
                        >
                          <option value="">Select employee</option>
                          {users.map((user) => (
                            <option key={user.id} value={user.id}>
                              {user.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="admin-field">
                        <label className="admin-label">Department</label>
                        <select
                          className="admin-select"
                          value={departmentId}
                          onChange={(e) => setDepartmentId(e.target.value)}
                          disabled={!canAllocate}
                          required
                        >
                          <option value="">Select department</option>
                          {departments.map((dept) => (
                            <option key={dept.id} value={dept.id}>
                              {dept.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="admin-field">
                      <label className="admin-label">Expected return date</label>
                      <input
                        className="admin-input"
                        type="date"
                        value={expectedReturnDate}
                        onChange={(e) => setExpectedReturnDate(e.target.value)}
                        disabled={!canAllocate}
                      />
                    </div>

                    {!canAllocate ? (
                      <p className="alloc-note">
                        You need to be an admin or asset manager to allocate assets.
                      </p>
                    ) : (
                      <button className="admin-button" type="submit" disabled={busy}>
                        {busy ? "Allocating…" : "Allocate asset"}
                      </button>
                    )}
                  </form>
                </div>
              ) : activeAllocation ? (
                <div className="admin-card">
                  <h2>Request transfer</h2>
                  <p className="alloc-source-line">
                    This asset is currently allocated to{" "}
                    <b>{recipientName(activeAllocation)}</b> (since{" "}
                    {formatDate(activeAllocation.allocatedAt)}). Reallocation moves
                    through an approval process.
                  </p>
                  <form className="admin-form" onSubmit={handleTransfer}>
                    <div className="admin-field">
                      <label className="admin-label">Destination type</label>
                      <select
                        className="admin-select"
                        value={destinationType}
                        onChange={(e) => setDestinationType(e.target.value)}
                      >
                        <option value="EMPLOYEE">Employee</option>
                        <option value="DEPARTMENT">Department</option>
                      </select>
                    </div>

                    {destinationType === "EMPLOYEE" ? (
                      <div className="admin-field">
                        <label className="admin-label">Destination employee</label>
                        <select
                          className="admin-select"
                          value={toEmployeeId}
                          onChange={(e) => setToEmployeeId(e.target.value)}
                          required
                        >
                          <option value="">Select employee</option>
                          {users.map((user) => (
                            <option key={user.id} value={user.id}>
                              {user.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="admin-field">
                        <label className="admin-label">Destination department</label>
                        <select
                          className="admin-select"
                          value={toDepartmentId}
                          onChange={(e) => setToDepartmentId(e.target.value)}
                          required
                        >
                          <option value="">Select department</option>
                          {departments.map((dept) => (
                            <option key={dept.id} value={dept.id}>
                              {dept.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <button className="admin-button" type="submit" disabled={busy}>
                      {busy ? "Submitting…" : "Submit transfer request"}
                    </button>
                  </form>
                </div>
              ) : (
                <div className="alloc-empty-select">
                  This asset is in the “{selectedAsset.status.replace(/_/g, " ")}”
                  state and is not available for allocation.
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="admin-card">
        <h2>Active allocations</h2>
        {activeAllocations.length === 0 ? (
          <p className="admin-empty">No active allocations.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Recipient</th>
                  <th>Allocated</th>
                  <th>Expected return</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {activeAllocations.map((allocation) => (
                  <tr key={allocation.id}>
                    <td>
                      {allocation.asset.assetTag} — {allocation.asset.name}
                    </td>
                    <td>{recipientName(allocation)}</td>
                    <td>{formatDate(allocation.allocatedAt)}</td>
                    <td>{formatDate(allocation.expectedReturnDate)}</td>
                    <td>
                      <span className="alloc-status-pill">{allocation.status.toLowerCase()}</span>
                    </td>
                    <td>
                      {canAllocate ? (
                        <button
                          className="admin-button admin-button-sm"
                          onClick={() => handleReturn(allocation.id)}
                          disabled={busy}
                        >
                          Return
                        </button>
                      ) : (
                        <span className="alloc-note">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="admin-card">
        <h2>Allocation history</h2>
        {history.length === 0 ? (
          <p className="admin-empty">No returned allocations yet.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Recipient</th>
                  <th>Allocated</th>
                  <th>Returned</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {history.map((allocation) => (
                  <tr key={allocation.id}>
                    <td>
                      {allocation.asset.assetTag} — {allocation.asset.name}
                    </td>
                    <td>{recipientName(allocation)}</td>
                    <td>{formatDate(allocation.allocatedAt)}</td>
                    <td>{formatDate(allocation.returnedAt)}</td>
                    <td>
                      <span className="alloc-status-pill">{allocation.status.toLowerCase()}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="admin-card">
        <h2>Transfer requests</h2>
        {transfers.length === 0 ? (
          <p className="admin-empty">No transfer requests.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Requested by</th>
                  <th>When</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {transfers.map((transfer) => {
                  const from = transfer.fromEmployee
                    ? transfer.fromEmployee.name
                    : transfer.fromDepartment
                    ? transfer.fromDepartment.name
                    : "—";
                  const to = transfer.toEmployee
                    ? transfer.toEmployee.name
                    : transfer.toDepartment
                    ? transfer.toDepartment.name
                    : "—";

                  return (
                    <tr key={transfer.id}>
                      <td>
                        {transfer.asset.assetTag} — {transfer.asset.name}
                      </td>
                      <td>{from}</td>
                      <td>{to}</td>
                      <td>{transfer.requestedBy.name}</td>
                      <td>{formatDate(transfer.requestedAt)}</td>
                      <td>
                        <span className="alloc-status-pill">
                          {transfer.status.toLowerCase()}
                        </span>
                      </td>
                      <td>
                        {transfer.status === "REQUESTED" && canApprove ? (
                          <div className="admin-inline-form">
                            <button
                              className="admin-button admin-button-sm"
                              onClick={() => handleDecide(transfer.id, "APPROVE")}
                              disabled={busy}
                            >
                              Approve
                            </button>
                            <button
                              className="admin-button admin-button-sm admin-button-danger"
                              onClick={() => handleDecide(transfer.id, "REJECT")}
                              disabled={busy}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="alloc-note">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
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

const CONDITIONS = ["GOOD", "FAIR", "DAMAGED"];
const STATUSES = [
  "AVAILABLE",
  "ALLOCATED",
  "RESERVED",
  "UNDER_MAINTENANCE",
  "LOST",
  "RETIRED",
  "DISPOSED",
];

export default function AdminAssets() {
  const assets = useAdminData("/api/admin/assets");
  const categories = useAdminData("/api/admin/categories");

  const [form, setForm] = useState({
    assetTag: "",
    name: "",
    categoryId: "",
    serialNumber: "",
    condition: "GOOD",
    status: "AVAILABLE",
    location: "",
    isBookable: false,
    acquisitionDate: "",
    acquisitionCost: "",
  });

  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  const assetList = assets.data ? assets.data.assets : [];
  const categoryList = categories.data ? categories.data.categories : [];

  async function handleCreate(event) {
    event.preventDefault();
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch("/api/admin/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assetTag: form.assetTag,
          name: form.name,
          categoryId: form.categoryId,
          serialNumber: form.serialNumber,
          condition: form.condition,
          status: form.status,
          location: form.location,
          isBookable: form.isBookable,
          acquisitionDate: form.acquisitionDate || null,
          acquisitionCost: form.acquisitionCost || null,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to create asset.");
      setMessage({ type: "success", text: payload.message });
      setForm({
        assetTag: "",
        name: "",
        categoryId: "",
        serialNumber: "",
        condition: "GOOD",
        status: "AVAILABLE",
        location: "",
        isBookable: false,
        acquisitionDate: "",
        acquisitionCost: "",
      });
      assets.reload();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  }

  if (assets.loading || categories.loading) return <Loading />;
  if (assets.error) return <ErrorState message={assets.error} />;
  if (categories.error) return <ErrorState message={categories.error} />;

  return (
    <div>
      <PageHeader
        title="Assets"
        desc="List and create organizational assets."
      />

      {message && (
        <div className={`admin-message admin-${message.type}`}>{message.text}</div>
      )}

      <div className="admin-card">
        <h2>Create Asset</h2>
        <form className="admin-form" onSubmit={handleCreate}>
          <div className="admin-field">
            <label className="admin-label">Asset Tag</label>
            <input
              className="admin-input"
              value={form.assetTag}
              onChange={(e) => setForm({ ...form, assetTag: e.target.value })}
              required
            />
          </div>

          <div className="admin-field">
            <label className="admin-label">Name</label>
            <input
              className="admin-input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>

          <div className="admin-field">
            <label className="admin-label">Category</label>
            <select
              className="admin-select"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              required
            >
              <option value="">Select category</option>
              {categoryList.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </div>

          <div className="admin-field">
            <label className="admin-label">Serial Number</label>
            <input
              className="admin-input"
              value={form.serialNumber}
              onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
            />
          </div>

          <div className="admin-field">
            <label className="admin-label">Condition</label>
            <select
              className="admin-select"
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value })}
            >
              {CONDITIONS.map((condition) => (
                <option key={condition} value={condition}>{condition}</option>
              ))}
            </select>
          </div>

          <div className="admin-field">
            <label className="admin-label">Status</label>
            <select
              className="admin-select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="admin-field">
            <label className="admin-label">Location</label>
            <input
              className="admin-input"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>

          <div className="admin-field">
            <label className="admin-label">Acquisition Date</label>
            <input
              className="admin-input"
              type="date"
              value={form.acquisitionDate}
              onChange={(e) => setForm({ ...form, acquisitionDate: e.target.value })}
            />
          </div>

          <div className="admin-field">
            <label className="admin-label">Acquisition Cost</label>
            <input
              className="admin-input"
              type="number"
              step="0.01"
              value={form.acquisitionCost}
              onChange={(e) => setForm({ ...form, acquisitionCost: e.target.value })}
            />
          </div>

          <div className="admin-checkbox-field">
            <input
              id="asset-bookable"
              type="checkbox"
              checked={form.isBookable}
              onChange={(e) => setForm({ ...form, isBookable: e.target.checked })}
            />
            <label htmlFor="asset-bookable">Bookable</label>
          </div>

          <button className="admin-button" type="submit" disabled={busy}>
            {busy ? "Creating…" : "Create"}
          </button>
        </form>
      </div>

      <div className="admin-table-wrap">
        {assetList.length === 0 ? (
          <EmptyState message="No assets yet." />
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Asset Tag</th>
                <th>Name</th>
                <th>Category</th>
                <th>Serial</th>
                <th>Location</th>
                <th>Condition</th>
                <th>Bookable</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {assetList.map((asset) => (
                <tr key={asset.id}>
                  <td>{asset.assetTag}</td>
                  <td>{asset.name}</td>
                  <td>{asset.category ? asset.category.name : "—"}</td>
                  <td>{asset.serialNumber || "—"}</td>
                  <td>{asset.location || "—"}</td>
                  <td><Badge value={asset.condition} /></td>
                  <td>{asset.isBookable ? "Yes" : "No"}</td>
                  <td><Badge value={asset.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
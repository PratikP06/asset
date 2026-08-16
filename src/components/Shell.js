"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import LogoutButton from "./LogoutButton";

const NAV = [
  { label: "Dashboard", href: "/", adminOnly: false },
  { label: "Organization Setup", href: "/admin/departments", adminOnly: true },
  { label: "Assets", href: "/admin/assets", adminOnly: true },
  { label: "Allocation & Transfer", href: null, adminOnly: false },
  { label: "Resource Booking", href: null, adminOnly: false },
  { label: "Maintenance", href: "/admin/maintenance", adminOnly: true },
  { label: "Audit", href: "/admin/audits", adminOnly: true },
  { label: "Reports", href: null, adminOnly: false },
  { label: "Notifications", href: null, adminOnly: false },
];

export default function Shell({ name, role, children }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isAdmin = role === "ADMIN";

  function close() {
    setOpen(false);
  }

  return (
    <div className="dash-shell">
      <aside className={`dash-sidebar${open ? " open" : ""}`}>
        <div className="dash-brand">
          Asset<span>Flow</span>
        </div>

        <nav className="dash-nav">
          {NAV.map((item) => {
            const enabled = item.href && (!item.adminOnly || isAdmin);

            if (!enabled) {
              return (
                <span key={item.label} className="dash-nav-link disabled">
                  <span className="dash-nav-dot" />
                  {item.label}
                </span>
              );
            }

            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

            return (
              <Link
                key={item.label}
                href={item.href}
                className={`dash-nav-link${active ? " active" : ""}`}
                onClick={close}
              >
                <span className="dash-nav-dot" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="dash-sidebar-footer">
          <div>
            <div className="dash-user-name">{name}</div>
            <div className="dash-user-role">{role.toLowerCase()}</div>
          </div>
          {isAdmin && (
            <Link href="/admin" onClick={close} className="dash-admin-link">
              Admin Console
            </Link>
          )}
          <LogoutButton />
        </div>
      </aside>

      <div className="dash-main">
        <div className="dash-topbar">
          <button
            className="dash-menu-toggle"
            type="button"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Close" : "Menu"}
          </button>
          <span className="dash-brand" style={{ padding: 0, fontSize: "1.1rem" }}>
            Asset<span>Flow</span>
          </span>
        </div>
        <div className="dash-main-inner">{children}</div>
      </div>
    </div>
  );
}
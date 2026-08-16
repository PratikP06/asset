"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import LogoutButton from "./LogoutButton";

const NAV = [
  { label: "Dashboard", href: "/dashboard", adminOnly: false },
  { label: "Allocation & Transfer", href: "/allocations", adminOnly: false },
  { label: "Maintenance", href: "/maintenance", adminOnly: false },
  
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
                  {item.label}
                </span>
              );
            }

            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.label}
                href={item.href}
                className={`dash-nav-link${active ? " active" : ""}`}
                onClick={close}
              >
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
            <Link href="/admin" onClick={close} className="dash-admin-button">
              Admin Dashboard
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
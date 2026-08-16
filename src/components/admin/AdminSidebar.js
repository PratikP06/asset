"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "../LogoutButton";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/departments", label: "Departments" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/assets", label: "Assets" },
  { href: "/admin/maintenance", label: "Maintenance" },
  { href: "/admin/audits", label: "Audits" },
  { href: "/admin/activity", label: "Activity Log" },
];

export default function AdminSidebar({ name, role }) {
  const pathname = usePathname();

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar-brand">AssetFlow Admin</div>

      <nav className="admin-nav">
        {links.map((link) => {
          const active =
            link.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(link.href);

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`admin-nav-link${active ? " active" : ""}`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="admin-sidebar-user">
        <span className="admin-sidebar-name">{name}</span>
        <span className="admin-sidebar-role">{role.toLowerCase()} role</span>
        <LogoutButton />
      </div>
    </aside>
  );
}
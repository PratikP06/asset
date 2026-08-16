import { requireAdmin } from "../../lib/admin";
import AdminSidebar from "@/components/admin/AdminSidebar";

export default async function AdminLayout({ children }) {
  const session = await requireAdmin();

  return (
    <div className="admin-shell">
      <AdminSidebar name={session.name} role={session.role} />
      <main className="admin-content">{children}</main>
    </div>
  );
}
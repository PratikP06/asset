import { redirect } from "next/navigation";
import { getSession } from "../../lib/session";
import Shell from "@/components/Shell";
import MaintenanceApp from "@/components/maintenance/MaintenanceApp";

export default async function MaintenancePage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return (
    <Shell name={session.name} role={session.role}>
      <MaintenanceApp role={session.role} />
    </Shell>
  );
}
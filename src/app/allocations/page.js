import { redirect } from "next/navigation";
import { getSession } from "../../lib/session";
import Shell from "@/components/Shell";
import AllocationsApp from "@/components/allocations/AllocationsApp";

export default async function AllocationsPage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return (
    <Shell name={session.name} role={session.role}>
      <AllocationsApp role={session.role} />
    </Shell>
  );
}
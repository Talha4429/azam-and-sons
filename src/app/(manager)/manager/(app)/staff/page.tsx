import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server-api";
import StaffList from "@/components/manager/StaffList";

export default async function StaffPage() {
  const me = await getCurrentUser();

  if (!me.ok && (me.status === 401 || me.status === 403)) {
    redirect("/manager/login");
  }
  if (!me.ok || me.data.role.toLowerCase() !== "admin") {
    notFound();
  }

  return <StaffList />;
}

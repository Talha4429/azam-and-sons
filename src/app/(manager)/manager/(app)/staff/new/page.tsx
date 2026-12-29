import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server-api";
import StaffForm from "@/components/manager/StaffForm";

export default async function NewStaffPage() {
  const me = await getCurrentUser();

  if (!me.ok && (me.status === 401 || me.status === 403)) {
    redirect("/manager/login");
  }
  if (!me.ok || me.data.role.toLowerCase() !== "admin") {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/manager/staff"
          className="text-sm font-medium text-brand hover:text-brand-dark hover:underline"
        >
          &larr; Back to staff
        </Link>
        <h1 className="mt-2 font-heading text-2xl font-bold text-navy">
          New Staff Member
        </h1>
      </div>

      <StaffForm mode="create" />
    </div>
  );
}

import { getCurrentUser } from "@/lib/server-api";
import ChangePasswordForm from "@/components/manager/ChangePasswordForm";

export default async function ChangePasswordPage() {
  const me = await getCurrentUser();
  const forced = me.ok && me.data.must_change_password;

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
      <h1 className="font-heading text-2xl font-bold text-navy">
        Change password
      </h1>
      {forced && (
        <p className="mt-2 text-sm text-steel">
          You are signed in with a temporary password. Choose a new password to
          continue.
        </p>
      )}
      <div className="mt-6">
        <ChangePasswordForm />
      </div>
    </div>
  );
}

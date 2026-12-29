import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser, serverApiFetch } from "@/lib/server-api";
import { formatDateTime, formatEventAction } from "@/lib/manager/format";
import type {
  PaginatedResponse,
  StaffEvent,
  StaffUser,
} from "@/lib/manager/types";
import StaffForm from "@/components/manager/StaffForm";
import ResetPasswordButton from "@/components/manager/ResetPasswordButton";
import QueryPagination from "@/components/manager/QueryPagination";

const EVENTS_PAGE_SIZE = 25;

export default async function StaffDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const [{ id }, { page }] = await Promise.all([params, searchParams]);
  const rawPage = Number(page ?? "1");
  const currentPage = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const userPath = `/api/users/${encodeURIComponent(id)}/`;

  const me = await getCurrentUser();

  if (!me.ok && (me.status === 401 || me.status === 403)) {
    redirect("/manager/login");
  }
  if (!me.ok || me.data.role.toLowerCase() !== "admin") {
    notFound();
  }

  const [userRes, eventsRes] = await Promise.all([
    serverApiFetch<StaffUser>(userPath),
    serverApiFetch<PaginatedResponse<StaffEvent>>(
      currentPage > 1 ? `${userPath}events/?page=${currentPage}` : `${userPath}events/`
    ),
  ]);

  if (!userRes.ok) {
    if (userRes.status === 404) {
      notFound();
    }
    if (userRes.status === 401 || userRes.status === 403) {
      redirect("/manager/login");
    }
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {userRes.detail || "Unable to load staff member."}
      </div>
    );
  }

  const user = userRes.data;
  const isSelf = user.id === me.data.id;
  const events = eventsRes.ok ? eventsRes.data : null;
  const totalPages = events
    ? Math.max(currentPage, Math.ceil(events.count / EVENTS_PAGE_SIZE))
    : 1;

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
          {user.full_name || user.username}
        </h1>
      </div>

      <StaffForm key={user.id} mode="edit" initialUser={user} />

      <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-3">
        <h2 className="font-heading text-lg font-semibold text-navy">
          Password
        </h2>
        {isSelf ? (
          <p className="text-sm text-steel">
            To change your own password, use{" "}
            <Link
              href="/manager/change-password"
              className="font-medium text-brand hover:text-brand-dark hover:underline"
            >
              Change password
            </Link>
            .
          </p>
        ) : (
          <ResetPasswordButton userId={user.id} username={user.username} />
        )}
      </section>

      <section className="rounded-lg border border-gray-200 bg-white overflow-hidden">
        <h2 className="px-6 pt-6 pb-3 font-heading text-lg font-semibold text-navy">
          Activity
        </h2>

        {!eventsRes.ok ? (
          <div className="mx-6 mb-6 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {eventsRes.detail || "Unable to load activity."}
          </div>
        ) : events && events.results.length === 0 ? (
          <p className="px-6 pb-6 text-sm text-steel">No activity recorded.</p>
        ) : (
          events && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-mist border-y border-gray-200 text-xs uppercase tracking-wide text-steel">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Action</th>
                      <th className="px-4 py-3 font-semibold">By</th>
                      <th className="px-4 py-3 font-semibold">When</th>
                      <th className="px-4 py-3 font-semibold">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {events.results.map((event) => (
                      <tr key={event.id}>
                        <td className="px-4 py-3 font-medium text-navy whitespace-nowrap">
                          {formatEventAction(event.action)}
                        </td>
                        <td className="px-4 py-3 text-steel whitespace-nowrap">
                          {event.actor_username || "—"}
                        </td>
                        <td className="px-4 py-3 text-steel whitespace-nowrap">
                          {formatDateTime(event.created_at)}
                        </td>
                        <td className="px-4 py-3 text-steel">
                          {event.note || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <QueryPagination
                currentPage={currentPage}
                totalPages={totalPages}
                count={events.count}
                hasPrevious={Boolean(events.previous)}
                hasNext={Boolean(events.next)}
              />
            </>
          )
        )}
      </section>
    </div>
  );
}

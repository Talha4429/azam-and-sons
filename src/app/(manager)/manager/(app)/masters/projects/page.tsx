import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server-api";
import { fetchAllPages } from "@/lib/manager/fetch-all";
import type { Project } from "@/lib/manager/types";
import SimpleListManager from "@/components/manager/SimpleListManager";

const WRITER_ROLES = new Set(["admin", "manager"]);

export default async function ProjectsPage() {
  const [me, projectsRes] = await Promise.all([
    getCurrentUser(),
    fetchAllPages<Project>("/api/projects/"),
  ]);

  if (!me.ok && (me.status === 401 || me.status === 403)) {
    redirect("/manager/login");
  }
  if (
    !projectsRes.ok &&
    (projectsRes.status === 401 || projectsRes.status === 403)
  ) {
    redirect("/manager/login");
  }

  const canWrite = me.ok && WRITER_ROLES.has(me.data.role.toLowerCase());
  const projects = projectsRes.ok ? projectsRes.data : [];

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold text-navy">Projects</h1>

      {!projectsRes.ok ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {projectsRes.detail || "Unable to load projects."}
        </div>
      ) : (
        <SimpleListManager
          title="Projects"
          endpoint="/api/projects"
          canWrite={canWrite}
          initialItems={projects}
          hasActiveToggle={true}
        />
      )}
    </div>
  );
}

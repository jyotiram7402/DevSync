import { FolderOpen } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BreadcrumbLabel } from "@/components/dashboard/breadcrumb-label";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { ProjectAdd, ProjectHeader, getProjectPermissions } from "@/features/projects";
import { getProject } from "@/features/projects/services/project-service";
import { BulkActionBar, SnippetPagination, getSnippetPermissions } from "@/features/snippets";
import { LiveSnippetFeed } from "@/features/snippets/components/live-snippet-feed";
import { listSnippets } from "@/features/snippets/services/snippet-service";
import type { SnippetListResult } from "@/features/snippets/types";

export const metadata = {
  title: "Project",
};

type SearchParams = Record<string, string | string[] | undefined>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function pageParam(value: string | string[] | undefined): number {
  const page = typeof value === "string" ? Number.parseInt(value, 10) : Number.NaN;
  return Number.isFinite(page) && page > 1 ? page : 1;
}

/**
 * A project and everything saved in it: text, links, images, documents and
 * files, newest first, live across devices. "Add to project" files a new item
 * here; project items show here only (not on Home, Snippets or the Library)
 * and each row has Copy / Open / Download, Keep and Delete.
 */
export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ projectId }, sp] = await Promise.all([params, searchParams]);
  if (!UUID.test(projectId)) notFound();
  const page = pageParam(sp.page);
  const projectHref = `/dashboard/projects/${projectId}`;

  const [projectResult, itemsResult] = await Promise.all([
    getProject(projectId),
    listSnippets({ projectId, page, sort: "created", contentOnly: false }),
  ]);

  if (!projectResult.ok) {
    if (projectResult.error.code === "NOT_FOUND") notFound();
    return (
      <ErrorState title="Couldn't load this project" description={projectResult.error.message}>
        <Button asChild variant="outline">
          <Link href={projectHref}>Try again</Link>
        </Button>
      </ErrorState>
    );
  }

  const { project, role } = projectResult.data;
  const permissions = getProjectPermissions(role);

  return (
    <div className="flex flex-col gap-6">
      <BreadcrumbLabel label={project.name} />
      <ProjectHeader project={project} permissions={permissions} />

      {!itemsResult.ok ? (
        <ErrorState title="Couldn't load this project's items" description={itemsResult.error.message}>
          <Button asChild variant="outline">
            <Link href={projectHref}>Try again</Link>
          </Button>
        </ErrorState>
      ) : (
        <ProjectItems
          result={itemsResult.data}
          projectId={projectId}
          projectName={project.name}
          projectHref={projectHref}
          canAdd={!project.archived}
        />
      )}
    </div>
  );
}

function ProjectItems({
  result,
  projectId,
  projectName,
  projectHref,
  canAdd,
}: {
  result: SnippetListResult;
  projectId: string;
  projectName: string;
  projectHref: string;
  /** Archived projects are read-only until restored. */
  canAdd: boolean;
}) {
  const { snippets, total, page, pageSize, totalPages, role, workspaceId } = result;
  const permissions = getSnippetPermissions(role);
  const add = canAdd && permissions.canCreate ? <ProjectAdd projectId={projectId} projectName={projectName} /> : null;

  if (snippets.length === 0 && page > 1 && total > 0) {
    return (
      <EmptyState
        title="Nothing on this page"
        description="This project's items are all on earlier pages."
        action={
          <Button asChild variant="outline">
            <Link href={projectHref}>Go to the first page</Link>
          </Button>
        }
      />
    );
  }

  return (
    <section aria-labelledby="project-items" className="flex flex-col gap-3">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-3">
        <h2 id="project-items" className="text-sm font-medium text-muted-foreground">
          {total === 0 ? "In this project" : total === 1 ? "1 item" : `${total} items`}
        </h2>
        {add}
      </div>

      {/* Live: what you add here on another device appears without a reload. */}
      <LiveSnippetFeed
        initial={snippets}
        workspaceId={workspaceId}
        permissions={permissions}
        query={{ status: "active", sort: "created", page, pageSize, projectId, contentOnly: false }}
        label="Items in this project"
        resetKey={`${projectHref}:${page}`}
        empty={
          <EmptyState
            icon={FolderOpen}
            title="Nothing in this project yet"
            description="Add text, a link, an image, a document or any file. It shows in this project only, on all your devices, and stays until you delete it."
            action={add}
          />
        }
      />

      <SnippetPagination page={page} totalPages={totalPages} />
      <BulkActionBar permissions={permissions} />
    </section>
  );
}

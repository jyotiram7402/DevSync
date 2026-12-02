import { ClipboardPaste } from "lucide-react";
import Link from "next/link";

import { InstallCard } from "@/components/pwa/install-card";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { LibraryStrip } from "@/features/dashboard/components/library-strip";
import { getDashboardOverview } from "@/features/dashboard/services/overview-service";
import { NotesWidget } from "@/features/notes/components/notes-widget";
import { getNoteBuckets } from "@/features/notes/services/note-service";
import { DeviceList } from "@/features/settings/components/device-list";
import { getSnippetPermissions } from "@/features/snippets";
import { LiveSnippetFeed } from "@/features/snippets/components/live-snippet-feed";
import { listSnippets } from "@/features/snippets/services/snippet-service";
import { getServerUser } from "@/lib/auth/session";
import { formatBytes } from "@/utils/formatters";

export const metadata = {
  title: "Home",
};

const LATEST_COUNT = 8;

/**
 * Home — everything you synced most recently (text, links, images, documents
 * and files together), ready to copy or download on this device; the
 * Library at a glance; your notes; and where you're signed in. Live: anything
 * saved on another device slides in here well under a second later, and the
 * rest of the page settles from the server shortly after.
 */
export default async function DashboardHomePage() {
  const [user, overviewResult, latestResult, notesResult] = await Promise.all([
    getServerUser(),
    getDashboardOverview(),
    listSnippets({ pageSize: LATEST_COUNT, sort: "created", contentOnly: false }),
    getNoteBuckets(),
  ]);
  const firstName = user?.displayName?.split(" ")[0];
  const title = firstName ? `Welcome back, ${firstName}` : "Welcome back";

  if (!overviewResult.ok) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title={title} />
        <ErrorState title="Couldn't load your workspace" description={overviewResult.error.message}>
          <Button asChild variant="outline">
            <Link href="/dashboard/home">Try again</Link>
          </Button>
        </ErrorState>
      </div>
    );
  }

  const overview = overviewResult.data;
  const { counts, storageUsedBytes, storageLimitBytes } = overview;
  const storagePercent =
    storageLimitBytes > 0 ? Math.min(100, Math.round((storageUsedBytes / storageLimitBytes) * 100)) : 0;
  const online = overview.devices.filter((device) => device.online).length;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={title} description="Everything you synced lately, ready on this device." />

      <InstallCard />

      <section aria-labelledby="home-latest" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="home-latest" className="text-base font-semibold">
            Recently synced
          </h2>
          <Button asChild variant="ghost" size="sm" className="-mr-2">
            <Link href="/dashboard/snippets">All snippets</Link>
          </Button>
        </div>
        {!latestResult.ok ? (
          <ErrorState title="Couldn't load your recent items" description={latestResult.error.message}>
            <Button asChild variant="outline">
              <Link href="/dashboard/home">Try again</Link>
            </Button>
          </ErrorState>
        ) : (
          /* Live: saves from any device land here without a reload. */
          <LiveSnippetFeed
            initial={latestResult.data.snippets}
            workspaceId={overview.workspaceId}
            permissions={getSnippetPermissions(latestResult.data.role)}
            query={{ status: "active", sort: "created", page: 1, pageSize: LATEST_COUNT, contentOnly: false }}
            label="Recently synced"
            resetKey="home"
            selectable={false}
            empty={
              <EmptyState
                icon={ClipboardPaste}
                title="Nothing saved yet"
                description="Paste text or a link, or add a photo or a file, with Add (Quick add on a computer). It shows up here and on your other devices right away."
                action={
                  <Button asChild>
                    <Link href="/dashboard/snippets/new">New snippet</Link>
                  </Button>
                }
              />
            }
          />
        )}
      </section>

      <section aria-labelledby="home-library" className="flex flex-col gap-3">
        <h2 id="home-library" className="text-base font-semibold">
          Library
        </h2>
        <LibraryStrip counts={counts} />
      </section>

      {notesResult.ok ? <NotesWidget buckets={notesResult.data} /> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="home-devices" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 id="home-devices" className="text-base font-semibold">
              Devices{" "}
              <span className="text-sm font-normal text-muted-foreground">
                {online > 0 ? `· ${online} active now` : null}
              </span>
            </h2>
            <Button asChild variant="ghost" size="sm" className="-mr-2">
              <Link href="/dashboard/settings#devices">Manage</Link>
            </Button>
          </div>
          {overview.devices.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Sign in on your phone or another computer and it shows up here.
            </p>
          ) : (
            <DeviceList devices={overview.devices.slice(0, 3)} />
          )}
        </section>

        <section aria-labelledby="home-storage" className="flex flex-col gap-3">
          <h2 id="home-storage" className="text-base font-semibold">
            Storage
          </h2>
          <div className="flex flex-col gap-2 rounded-lg border border-border p-4">
            <Progress value={storagePercent} label="Storage used" />
            <p className="text-sm text-muted-foreground">
              {formatBytes(storageUsedBytes)} of {formatBytes(storageLimitBytes)} used ({storagePercent}%)
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

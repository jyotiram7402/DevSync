import { Archive, Pin } from "lucide-react";

import { ItemPreview } from "@/components/items/item-preview";
import { ItemRow, MetaDot } from "@/components/items/item-row";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/ui/copy-button";
import { RelativeTime } from "@/components/ui/relative-time";
import { KeepButton } from "@/features/snippets/components/keep-button";
import { SnippetMenu } from "@/features/snippets/components/snippet-menu";
import { SnippetSelectCheckbox } from "@/features/snippets/components/snippet-select-checkbox";
import { snippetTitleAndPreview } from "@/features/snippets/display";
import { getLanguageLabel } from "@/features/snippets/languages";
import type { SnippetPermissions } from "@/features/snippets/permissions";
import type { Snippet } from "@/features/snippets/types";
import { ITEM_KINDS, isCodeLikeKind, resolveItemKind } from "@/lib/item-kinds";
import { expiryLabel } from "@/lib/retention";

/**
 * A snippet in a feed, from the shared item family. `selectable` adds the
 * checkbox for bulk actions (lists that have the bulk action bar). The star
 * keeps the item past the retention window; the badge says when it goes.
 */
export function SnippetRow({
  snippet,
  permissions,
  selectable = true,
}: {
  snippet: Snippet;
  permissions: SnippetPermissions;
  selectable?: boolean;
}) {
  const kind = resolveItemKind(snippet.type);
  const { title, preview } = snippetTitleAndPreview(snippet);
  const kept = snippet.pinned || snippet.favorite;
  const language = snippet.language && snippet.language !== "plaintext" ? getLanguageLabel(snippet.language) : null;

  return (
    <ItemRow
      kind={kind}
      title={title}
      href={`/dashboard/snippets/${snippet.id}`}
      leading={selectable ? <SnippetSelectCheckbox snippetId={snippet.id} label={title} /> : undefined}
      badges={
        snippet.pinned || snippet.archived ? (
          <>
            {snippet.pinned ? (
              <>
                <Pin className="size-3.5 fill-current text-muted-foreground" aria-hidden="true" />
                <span className="sr-only">Pinned</span>
              </>
            ) : null}
            {snippet.archived ? (
              <>
                <Archive className="size-3.5 text-muted-foreground" aria-hidden="true" />
                <span className="sr-only">Archived</span>
              </>
            ) : null}
          </>
        ) : null
      }
      preview={preview ? <ItemPreview text={preview} code={isCodeLikeKind(kind)} /> : null}
      meta={
        <>
          <span>{ITEM_KINDS[kind].label}</span>
          {language ? (
            <>
              <MetaDot />
              <span>{language}</span>
            </>
          ) : null}
          <MetaDot />
          <RelativeTime value={snippet.updatedAt} />
          {snippet.archived ? null : (
            <Badge variant={kept ? "primary" : "muted"}>{expiryLabel(snippet.createdAt, kept)}</Badge>
          )}
        </>
      }
      primaryAction={<CopyButton value={snippet.content} srContext={title} />}
      menu={
        <span className="flex items-center">
          {permissions.canFavorite ? (
            <KeepButton snippetId={snippet.id} kept={snippet.favorite} size="icon-sm" />
          ) : null}
          <SnippetMenu snippet={snippet} permissions={permissions} />
        </span>
      }
    />
  );
}

"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { useSnippetActions } from "@/features/snippets/hooks/use-snippet-actions";

/**
 * Delete for any saved item (link, image, document, file, snippet), without
 * waiting for it to expire. Asks first; the item then leaves every device at
 * once and its file is removed from storage by the retention job.
 */
export function DeleteItemButton({
  snippetId,
  name,
  iconOnly = false,
  size = "sm",
  redirectTo,
  onDeleted,
}: {
  snippetId: string;
  /** What is being deleted, for the question and for screen readers. */
  name: string;
  /** A bin icon alone (rows); otherwise a "Delete" button. */
  iconOnly?: boolean;
  size?: "default" | "sm";
  /** Where to go afterwards, when the page being viewed is the deleted item's. */
  redirectTo?: string;
  onDeleted?: () => void;
}) {
  const actions = useSnippetActions();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    const deleted = await actions.softDelete(snippetId);
    setPending(false);
    if (!deleted) return;
    setOpen(false);
    onDeleted?.();
    if (redirectTo) router.replace(redirectTo);
  }

  return (
    <>
      {iconOnly ? (
        <IconButton label={`Delete ${name}`} icon={Trash2} size="sm" onClick={() => setOpen(true)} />
      ) : (
        <Button type="button" variant="outline" size={size} onClick={() => setOpen(true)}>
          <Trash2 aria-hidden="true" />
          Delete
        </Button>
      )}
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={() => void confirm()}
        title="Delete this item?"
        description={`"${name}" is removed from all your devices now. This can't be undone.`}
        confirmLabel="Delete"
        destructive
        pending={pending}
      />
    </>
  );
}

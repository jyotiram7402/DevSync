"use client";

import { Star } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useSnippetActions } from "@/features/snippets/hooks/use-snippet-actions";
import { RETENTION_DAYS } from "@/lib/retention";
import { cn } from "@/utils/cn";

/**
 * The star on a saved item: "Keep". A kept item is not deleted after the
 * retention window; it stays until you delete it yourself. The star fills at
 * once and goes back if the save fails.
 */
export function KeepButton({
  snippetId,
  kept,
  size = "icon",
  className,
}: {
  snippetId: string;
  kept: boolean;
  /** `icon` and `icon-sm` show the star alone; `sm` and `default` add the word. */
  size?: "default" | "sm" | "icon" | "icon-sm";
  className?: string;
}) {
  const actions = useSnippetActions();
  const [prevKept, setPrevKept] = useState(kept);
  const [value, setValue] = useState(kept);
  const [pending, setPending] = useState(false);

  // The list re-rendered with a newer answer (e.g. changed on another device).
  if (prevKept !== kept) {
    setPrevKept(kept);
    setValue(kept);
  }

  async function toggle() {
    if (pending) return;
    const next = !value;
    setValue(next);
    setPending(true);
    const ok = await actions.setFavorite(snippetId, next);
    setPending(false);
    if (!ok) setValue(!next);
  }

  const iconOnly = size === "icon" || size === "icon-sm";

  return (
    <Button
      type="button"
      variant={iconOnly ? "ghost" : "outline"}
      size={size}
      aria-pressed={value}
      aria-label={iconOnly ? "Keep" : undefined}
      title={
        value
          ? "Kept: stays until you delete it"
          : `Keep: don't delete this after ${RETENTION_DAYS} days`
      }
      onClick={() => void toggle()}
      className={className}
    >
      <Star aria-hidden="true" className={cn("size-4", value && "fill-current text-favorite")} />
      {iconOnly ? null : value ? "Kept" : "Keep"}
    </Button>
  );
}

"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { QuickCapture } from "@/features/capture/quick-capture";

/**
 * Add to this project: the same box as Quick add (text, a link, an image, a
 * document or any file), but what you save is filed here. It shows in this
 * project only, on all your devices, and stays until you delete it.
 */
export function ProjectAdd({ projectId, projectName }: { projectId: string; projectName: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" size="sm" onClick={() => setOpen(true)}>
        <Plus aria-hidden="true" />
        Add to project
      </Button>
      <QuickCapture
        open={open}
        onClose={() => setOpen(false)}
        project={{ id: projectId, name: projectName }}
      />
    </>
  );
}

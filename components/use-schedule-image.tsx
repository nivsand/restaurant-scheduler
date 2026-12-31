"use client";

import { useEffect, useState } from "react";
import {
  renderScheduleImage,
  scheduleImageFilename,
  type ScheduleImageKind,
} from "@/lib/schedule-image";

interface ReadyImage {
  url: string;
  filename: string;
}

export function useScheduleImage(weekId: string) {
  const [exporting, setExporting] = useState<ScheduleImageKind | null>(null);
  const [ready, setReady] = useState<ReadyImage | null>(null);

  // The URL stays valid while the manual download link is on screen.
  useEffect(() => {
    if (!ready) return;
    return () => URL.revokeObjectURL(ready.url);
  }, [ready]);

  /** Creates and downloads the image. Rejects with a user-readable message. */
  async function exportImage(kind: ScheduleImageKind) {
    setReady(null);
    setExporting(kind);
    try {
      const blob = await renderScheduleImage(weekId, kind);
      const image = {
        url: URL.createObjectURL(blob),
        filename: scheduleImageFilename(weekId, kind),
      };
      setReady(image);
      const link = document.createElement("a");
      link.href = image.url;
      link.download = image.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      setExporting(null);
    }
  }

  return { exporting, ready, exportImage };
}

/** Shown after an export, in case the browser held back the automatic download. */
export function ScheduleImageReady({ image }: { image: ReadyImage | null }) {
  if (!image) return null;
  return (
    <p role="status" className="text-xs text-emerald-700">
      ✓ התמונה מוכנה.{" "}
      <a href={image.url} download={image.filename} className="font-semibold underline">
        לא ירדה? לחצו כאן להורדה
      </a>
    </p>
  );
}

"use client";

import { useEffect, useRef } from "react";
import {
  SCHEDULE_IMAGE_MESSAGE,
  type ScheduleImageMessage,
} from "@/lib/schedule-image";

// Phones and tablets refuse canvases above 4096x4096 (iOS Safari returns a
// blank image), computers handle this comfortably.
const MAX_SIDE_DESKTOP = 6000;
const MAX_SIDE_TOUCH = 4096;

/**
 * Rendered only with ?capture=<id>, inside the iframe that renderScheduleImage
 * creates. Captures `targetId` as a square PNG and posts it to the parent page.
 */
export function ScheduleImageCapture({
  captureId,
  targetId,
  padding,
}: {
  captureId: string;
  targetId: string;
  /** White margin on each side, as a fraction of the content's longer side */
  padding: number;
}) {
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current || window.parent === window) return;
    startedRef.current = true;
    const send = (message: ScheduleImageMessage) =>
      window.parent.postMessage(message, window.location.origin);

    captureSquare(targetId, padding).then(
      (blob) => send({ type: SCHEDULE_IMAGE_MESSAGE, id: captureId, ok: true, blob }),
      (err) =>
        send({
          type: SCHEDULE_IMAGE_MESSAGE,
          id: captureId,
          ok: false,
          error: err instanceof Error ? err.message : "שגיאה לא ידועה",
        }),
    );
  }, [captureId, targetId, padding]);

  return null;
}

async function captureSquare(targetId: string, padding: number): Promise<Blob> {
  const node = document.getElementById(targetId);
  if (!node) throw new Error("אזור הסידור לא נמצא");

  const { toCanvas } = await import("html-to-image");
  await document.fonts.ready;

  const width = node.scrollWidth;
  const height = node.scrollHeight;
  const longest = Math.max(width, height);
  const maxSide =
    navigator.maxTouchPoints > 0 ? MAX_SIDE_TOUCH : MAX_SIDE_DESKTOP;
  const pixelRatio = maxSide / (longest * (1 + padding * 2));
  const options = {
    backgroundColor: "#ffffff",
    width,
    height,
    cacheBust: true,
    // Safari reports leftover container space as a margin on this node, which
    // would shift the copy sideways and cut off the last day.
    style: { margin: "0" },
  };

  // Safari can paint the first capture before the embedded fonts are decoded,
  // so a tiny throwaway capture warms them up.
  await toCanvas(node, { ...options, pixelRatio: 0.1 });
  const content = await toCanvas(node, { ...options, pixelRatio });

  const canvas = document.createElement("canvas");
  canvas.width = maxSide;
  canvas.height = maxSide;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("הדפדפן לא הצליח ליצור תמונה");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, maxSide, maxSide);
  ctx.drawImage(
    content,
    Math.round((maxSide - content.width) / 2),
    Math.round((maxSide - content.height) / 2),
  );

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("הדפדפן לא הצליח ליצור תמונה");
  return blob;
}

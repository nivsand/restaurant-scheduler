"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { exportScheduleExcelAction } from "@/app/(app)/schedule/export-actions";
import { ScheduleImageReady, useScheduleImage } from "@/components/use-schedule-image";
import type { ScheduleImageKind } from "@/lib/schedule-image";

export function PrintControls({ weekId }: { weekId: string }) {
  const [downloading, setDownloading] = useState<"pdf" | "xlsx" | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { exporting, ready, exportImage } = useScheduleImage(weekId);

  async function downloadImage(kind: ScheduleImageKind) {
    setError(null);
    try {
      await exportImage(kind);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function downloadPdf() {
    setError(null);
    setDownloading("pdf");
    const endpoint = `/api/schedule/${weekId}/pdf`;
    console.log("[schedule-pdf-export] client path=puppeteer-route", {
      endpoint,
      weekId,
    });
    try {
      const response = await fetch(endpoint, {
        credentials: "same-origin",
      });
      console.log("[schedule-pdf-export] client response", {
        exportId: response.headers.get("x-schedule-pdf-export-id"),
        fallback: response.headers.get("x-schedule-pdf-fallback"),
        path: response.headers.get("x-schedule-pdf-export-path"),
        renderer: response.headers.get("x-schedule-pdf-renderer"),
        status: response.status,
        styleCellBg: response.headers.get("x-schedule-pdf-style-cell-bg"),
        styleDirection: response.headers.get("x-schedule-pdf-style-direction"),
      });
      if (!response.ok) throw new Error("ייצוא PDF נכשל");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = `schedule-${weekId}.pdf`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.warn("[schedule-pdf-export] client fallback=image", err);
      // Server PDF unavailable: give the user the image instead.
      await downloadImage("regular");
    } finally {
      setDownloading(null);
    }
  }

  function downloadExcel() {
    setError(null);
    setDownloading("xlsx");
    startTransition(async () => {
      try {
        const buffer = await exportScheduleExcelAction(weekId);
        // buffer is a base64 string for safe transit through server actions
        const bin = atob(buffer);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const blob = new Blob([bytes], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.download = `schedule-${weekId}.xlsx`;
        link.href = url;
        link.click();
        URL.revokeObjectURL(url);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setDownloading(null);
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={downloadPdf}
          variant="secondary"
          size="sm"
          disabled={downloading === "pdf"}
        >
          {downloading === "pdf" ? "מייצא..." : "🖨 PDF"}
        </Button>
        <Button
          onClick={() => downloadImage("regular")}
          variant="secondary"
          size="sm"
          disabled={exporting !== null}
        >
          {exporting === "regular" ? "מייצא..." : "🖼 תמונה"}
        </Button>
        <Button
          onClick={() => downloadImage("whatsapp")}
          variant="secondary"
          size="sm"
          disabled={exporting !== null}
          title="תמונה עם שוליים לבנים, מותאמת לחיתוך העגול של WhatsApp"
        >
          {exporting === "whatsapp" ? "מייצא..." : "📸 פרופיל WhatsApp"}
        </Button>
        <Button
          onClick={downloadExcel}
          variant="secondary"
          size="sm"
          disabled={downloading === "xlsx" || isPending}
        >
          {downloading === "xlsx" ? "מייצא..." : "📊 Excel"}
        </Button>
      </div>
      <ScheduleImageReady image={ready} />
      {error && (
        <div className="text-xs text-rose-600">{error}</div>
      )}
    </div>
  );
}

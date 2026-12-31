"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { exportScheduleExcelAction } from "@/app/(app)/schedule/export-actions";
import { ScheduleImageReady, useScheduleImage } from "@/components/use-schedule-image";
import type { ScheduleImageKind } from "@/lib/schedule-image";

export function ExportWeekButtons({ weekId }: { weekId: string }) {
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
      const a = document.createElement("a");
      a.download = `schedule-${weekId}.pdf`;
      a.href = url;
      a.click();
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
        const b64 = await exportScheduleExcelAction(weekId);
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const blob = new Blob([bytes], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
        const a = document.createElement("a");
        a.download = `schedule-${weekId}.xlsx`;
        a.href = URL.createObjectURL(blob);
        a.click();
        URL.revokeObjectURL(a.href);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setDownloading(null);
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      <Button
        variant="secondary"
        size="sm"
        onClick={downloadPdf}
        disabled={downloading === "pdf"}
      >
        {downloading === "pdf" ? "..." : "🖨 PDF"}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => downloadImage("regular")}
        disabled={exporting !== null}
      >
        {exporting === "regular" ? "..." : "🖼 תמונה"}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => downloadImage("whatsapp")}
        disabled={exporting !== null}
        title="תמונה עם שוליים לבנים, מותאמת לחיתוך העגול של WhatsApp"
      >
        {exporting === "whatsapp" ? "..." : "📸 פרופיל"}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={downloadExcel}
        disabled={downloading === "xlsx" || isPending}
      >
        {downloading === "xlsx" ? "..." : "📊 Excel"}
      </Button>
      {ready && (
        <div className="basis-full">
          <ScheduleImageReady image={ready} />
        </div>
      )}
      {error && (
        <div className="basis-full text-xs text-rose-600">{error}</div>
      )}
    </div>
  );
}

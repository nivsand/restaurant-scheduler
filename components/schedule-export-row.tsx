"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { exportScheduleExcelAction } from "@/app/(app)/schedule/export-actions";
import { ScheduleImageReady, useScheduleImage } from "@/components/use-schedule-image";
import type { ScheduleImageKind } from "@/lib/schedule-image";

// Visible export row on the schedule editor itself. Everything downloads from
// this page, without opening another tab.
export function ScheduleExportRow({ weekId }: { weekId: string }) {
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
    <div className="rounded-2xl border border-cream-200 bg-white p-3 sm:p-4">
      <div className="mb-2 flex items-center gap-2">
        <span className="text-base">📤</span>
        <h3 className="text-sm font-semibold text-brown-900">
          ייצוא ושיתוף
        </h3>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Button
          onClick={downloadPdf}
          variant="secondary"
          className="justify-start"
          disabled={downloading === "pdf"}
        >
          <span className="text-base">🖨</span>
          <span>{downloading === "pdf" ? "מייצא..." : "PDF"}</span>
        </Button>
        <Button
          onClick={() => downloadImage("regular")}
          variant="secondary"
          className="justify-start"
          disabled={exporting !== null}
        >
          <span className="text-base">🖼</span>
          <span>{exporting === "regular" ? "מייצא..." : "תמונה רגילה"}</span>
        </Button>
        <Button
          onClick={() => downloadImage("whatsapp")}
          variant="secondary"
          className="justify-start"
          disabled={exporting !== null}
          title="תמונה עם שוליים לבנים, מותאמת לחיתוך העגול של WhatsApp"
        >
          <span className="text-base">📸</span>
          <span>{exporting === "whatsapp" ? "מייצא..." : "פרופיל WhatsApp"}</span>
        </Button>
        <Button
          onClick={downloadExcel}
          variant="secondary"
          className="justify-start"
          disabled={downloading === "xlsx" || isPending}
        >
          <span className="text-base">📊</span>
          <span>{downloading === "xlsx" ? "מייצא..." : "Excel"}</span>
        </Button>
      </div>
      {error && (
        <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 p-2 text-xs text-rose-700">
          {error}
        </div>
      )}
      <div className="mt-2">
        <ScheduleImageReady image={ready} />
      </div>
      <p className="mt-2 text-[11px] text-brown-400">
        שתי התמונות מרובעות וברזולוציה גבוהה. &quot;תמונה רגילה&quot; ממלאת את כל
        הריבוע, &quot;פרופיל WhatsApp&quot; עם שוליים לחיתוך העגול.
      </p>
    </div>
  );
}

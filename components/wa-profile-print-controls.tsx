"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ScheduleImageReady, useScheduleImage } from "@/components/use-schedule-image";

export function WaProfilePrintControls({ weekId }: { weekId: string }) {
  const [error, setError] = useState<string | null>(null);
  const { exporting, ready, exportImage } = useScheduleImage(weekId);

  async function download() {
    setError(null);
    try {
      await exportImage("whatsapp");
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1.5 print:hidden" data-no-export="true">
      <Button onClick={download} disabled={exporting !== null} size="sm">
        {exporting ? "מייצא..." : "📥 שמור תמונה לפרופיל WhatsApp"}
      </Button>
      <ScheduleImageReady image={ready} />
      {error && <p className="text-xs text-rose-600">{error}</p>}
      <p className="text-xs text-brown-400">
        תמונה מרובעת ברזולוציה גבוהה · מתאימה לפרופיל קבוצת WhatsApp
      </p>
    </div>
  );
}

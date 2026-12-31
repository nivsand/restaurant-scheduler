// Client-side image export, shared by every "image" / "WhatsApp profile" button.
//
// The dedicated print page is rendered in a hidden same-origin iframe, captures
// itself (see ScheduleImageCapture) and posts the PNG back. The download then
// happens in the page the user clicked in. Do not go back to opening a tab that
// downloads and closes itself: popup blockers and Safari's "allow downloads?"
// prompt make that fail silently.

export type ScheduleImageKind = "regular" | "whatsapp";

export const SCHEDULE_IMAGE_MESSAGE = "schedule-image-export";

export type ScheduleImageMessage =
  | { type: typeof SCHEDULE_IMAGE_MESSAGE; id: string; ok: true; blob: Blob }
  | { type: typeof SCHEDULE_IMAGE_MESSAGE; id: string; ok: false; error: string };

const TIMEOUT_MS = 60_000;
// Fixed layout viewport, so the image never depends on the user's window size.
const FRAME_WIDTH = 1440;
const FRAME_HEIGHT = 1200;

export function scheduleImageFilename(weekId: string, kind: ScheduleImageKind) {
  return kind === "whatsapp"
    ? `schedule-${weekId}-whatsapp-profile.png`
    : `schedule-${weekId}.png`;
}

export function renderScheduleImage(
  weekId: string,
  kind: ScheduleImageKind,
): Promise<Blob> {
  const path =
    kind === "whatsapp"
      ? `/schedule/${weekId}/print/whatsapp`
      : `/schedule/${weekId}/print`;

  // Matches the reply to this export. (Comparing event.source with the iframe's
  // contentWindow is not reliable in Safari's engine.)
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  return new Promise((resolve, reject) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    // Stays inside the viewport (but invisible): browsers throttle rendering of
    // offscreen and display:none frames, which would stall the capture.
    frame.style.cssText = `position:fixed;top:0;left:0;width:${FRAME_WIDTH}px;height:${FRAME_HEIGHT}px;border:0;opacity:0;pointer-events:none;z-index:-1;`;

    const finish = (settle: () => void) => {
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      frame.remove();
      settle();
    };
    const fail = (message: string) => finish(() => reject(new Error(message)));

    const onMessage = (event: MessageEvent<ScheduleImageMessage>) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (data?.type !== SCHEDULE_IMAGE_MESSAGE || data.id !== id) return;
      if (data.ok) finish(() => resolve(data.blob));
      else fail(`יצירת התמונה נכשלה: ${data.error}`);
    };

    const timer = setTimeout(
      () => fail("יצירת התמונה נמשכה יותר מדי זמן. נסו שוב."),
      TIMEOUT_MS,
    );

    frame.onload = () => {
      const landed = frame.contentWindow?.location.pathname;
      if (landed === "/login") {
        fail("החיבור למערכת פג. התחברו מחדש ונסו שוב.");
      } else if (landed !== path) {
        fail("טעינת הסידור לייצוא נכשלה. נסו שוב.");
      }
    };
    frame.onerror = () => fail("טעינת הסידור לייצוא נכשלה. נסו שוב.");

    window.addEventListener("message", onMessage);
    frame.src = `${path}?capture=${id}`;
    document.body.appendChild(frame);
  });
}

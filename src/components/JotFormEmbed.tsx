import { useEffect, useRef } from "react";
import { formIsConfigured } from "../config/forms";

const FORM_ORIGIN = "https://form.jotform.com";

/**
 * Embeds a JotForm inline and sizes the iframe to its content.
 *
 * An embedded JotForm posts `setHeight:<px>:<formId>` to its parent once it has
 * rendered (and again whenever its height changes, e.g. validation errors).
 * JotForm's official embed-handler script does this same listening, but it is
 * loaded asynchronously and routinely attaches *after* the iframe has already
 * posted its one initial height, so the message is lost and the handler sits
 * at its default of 0px — which, with scrolling disabled, hid the Submit
 * button on the 38-field intake form. Listening here, synchronously on mount,
 * avoids that race.
 */
export function JotFormEmbed({ formId, title }: { formId: string; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const configured = formIsConfigured(formId);

  useEffect(() => {
    if (!configured) return;

    const onMessage = (e: MessageEvent) => {
      if (e.origin !== FORM_ORIGIN || typeof e.data !== "string") return;
      const el = ref.current;
      if (!el) return;

      // "setHeight:4660:262385818412158"
      const m = e.data.match(/^setHeight:(\d+):(\d+)$/);
      if (m && m[2] === formId) {
        el.style.height = `${m[1]}px`;
        return;
      }
      // Sent on validation errors / page changes so the user sees the form top.
      if (e.data.startsWith("scrollIntoView")) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [formId, configured]);

  if (!configured) {
    return (
      <div className="rounded-3xl border border-dashed border-border bg-card/60 p-10 text-center">
        <p className="text-foreground/70">This form is not connected yet.</p>
        <p className="mt-2 text-sm text-foreground/50">
          Add its JotForm id in <code>src/config/forms.ts</code>.
        </p>
      </div>
    );
  }

  const parentURL =
    typeof window !== "undefined" ? encodeURIComponent(window.location.href) : "";

  // No `scrolling="no"`: if a height message were ever missed, the form must
  // still be scrollable internally so the Submit button stays reachable.
  return (
    <iframe
      ref={ref}
      id={`JotFormIFrame-${formId}`}
      title={title}
      src={`${FORM_ORIGIN}/${formId}?isIframeEmbed=1&parentURL=${parentURL}`}
      allow="geolocation; microphone; camera; fullscreen"
      className="w-full min-h-[900px] rounded-3xl border-0 bg-transparent"
      style={{ minWidth: "100%" }}
    />
  );
}

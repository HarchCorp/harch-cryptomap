import { FlaskConical } from "lucide-react";

/** Honest status marker — house convention from the corporate site:
 * never present a laboratory prototype as a deployed product. */
export function StatusBadge() {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3 py-1">
      <FlaskConical className="size-3.5 text-primary" aria-hidden="true" />
      <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-primary">
        Laboratory prototype — in development
      </span>
    </span>
  );
}
